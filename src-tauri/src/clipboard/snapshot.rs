//! Everything the person had copied, kept while Echo borrows the clipboard for one paste.

use anyhow::{anyhow, ensure, Context, Result};
use std::time::{Duration, Instant};

use crate::managers::timeout::run_with_timeout;

mod format_rules;
#[cfg(target_os = "linux")]
mod linux;
#[cfg(target_os = "macos")]
mod macos;
#[cfg(target_os = "windows")]
mod windows;

#[cfg(target_os = "linux")]
use linux as platform;
#[cfg(target_os = "macos")]
use macos as platform;
#[cfg(target_os = "windows")]
use windows as platform;

/// The app something was copied from serves every byte, and the paste waits for it.
const PATIENCE: Duration = Duration::from_secs(1);

/// Polish shows it as it is, after changing nothing.
const NOT_KEPT: &str =
    "Echo couldn’t save what you had copied. Copy something else, then try again.";

#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) struct ClipboardFormat {
    /// A type identifier on macOS, an atom or MIME type on Linux, a format number on Windows.
    pub(crate) name: String,
    pub(crate) data: Vec<u8>,
}

/// One copied thing in every form its app offered it.
pub(crate) type ClipboardItem = Vec<ClipboardFormat>;

#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) struct ClipboardSnapshot {
    /// macOS keeps one item per copied file; Windows and Linux only ever hold one item.
    pub(crate) items: Vec<ClipboardItem>,
}

impl ClipboardSnapshot {
    /// The whole clipboard or an error, never a part of it. On X11 the main thread may be the one serving the copy, so it must not wait here.
    pub(crate) fn take() -> Result<Self> {
        let deadline = Instant::now() + PATIENCE;
        let items = run_with_timeout(move || platform::copied_items(deadline), PATIENCE)
            .map_err(|_| anyhow!(TOO_SLOW))
            .and_then(|read| read)
            .inspect_err(|error| log::warn!("Could not keep what was copied: {error:#}"))
            .context(NOT_KEPT)?;
        Ok(Self { items })
    }

    pub(crate) fn put_back(&self) -> Result<()> {
        platform::copy_items(&self.items)
    }
}

const TOO_SLOW: &str = "the app it was copied from takes too long";

/// A format its app refuses is left out. Anything that would leave less than the rest is a failure, because it would pass for all there was.
fn readable_formats(
    names: impl IntoIterator<Item = String>,
    deadline: Instant,
    read: impl Fn(&str) -> Result<Option<Vec<u8>>>,
) -> Result<ClipboardItem> {
    let mut formats = Vec::new();
    let mut offers_something = false;
    for name in names {
        offers_something = true;
        ensure!(Instant::now() < deadline, TOO_SLOW);
        if let Some(data) = read(&name)? {
            formats.push(ClipboardFormat { name, data });
        }
    }
    ensure!(
        !formats.is_empty() || !offers_something,
        "the app it was copied from hands over none of its formats"
    );
    Ok(formats)
}

#[cfg(test)]
mod tests {
    use super::readable_formats;
    use anyhow::{bail, Result};
    use std::cell::Cell;
    use std::time::{Duration, Instant};

    fn offered() -> [String; 2] {
        ["image/png".to_string(), "text/plain".to_string()]
    }

    fn soon() -> Instant {
        Instant::now() + Duration::from_secs(5)
    }

    #[test]
    fn a_format_its_app_no_longer_serves_does_not_cost_the_others() -> Result<()> {
        let formats = readable_formats(offered(), soon(), |name| {
            Ok((name == "text/plain").then(|| b"copied".to_vec()))
        })?;

        let names: Vec<_> = formats.iter().map(|format| format.name.as_str()).collect();
        assert_eq!(names, ["text/plain"]);
        Ok(())
    }

    /// Put back, half a snapshot would pass for everything that was copied.
    #[test]
    fn one_silent_format_costs_the_whole_snapshot_and_ends_the_reading() {
        let reads = Cell::new(0);
        let formats = readable_formats(offered(), soon(), |_| {
            reads.set(reads.get() + 1);
            bail!("no answer")
        });

        assert!(formats.is_err());
        assert_eq!(reads.get(), 1);
    }

    #[test]
    fn no_format_is_asked_for_past_the_deadline() {
        let formats = readable_formats(offered(), Instant::now(), |name| {
            panic!("{name} was read too late")
        });
        assert!(formats.is_err());
    }

    /// Put back, an empty snapshot clears the clipboard.
    #[test]
    fn a_copy_nothing_can_be_kept_of_is_not_an_empty_clipboard() {
        assert!(readable_formats(offered(), soon(), |_| Ok(None)).is_err());
        assert!(readable_formats([], soon(), |_| Ok(None)).is_ok_and(|kept| kept.is_empty()));
    }
}
