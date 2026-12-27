#[cfg(any(target_os = "windows", target_os = "linux", test))]
mod terminal;
#[cfg(target_os = "windows")]
mod uia_selection;
#[cfg(target_os = "linux")]
mod x11_selection;

use anyhow::Result;
use clipboard_rs::Clipboard;

use super::selection::{ClipboardPort, FocusPort, KeyboardPort};
use crate::clipboard::offer::Offer;
use crate::clipboard::snapshot::ClipboardSnapshot;
use crate::clipboard::system::with_system_clipboard;
#[cfg(not(target_os = "linux"))]
use crate::managers::app_context::{FocusedAppProvider, PlatformFocusedAppProvider};

#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) enum DirectSelection {
    Empty,
    /// A terminal holds no selection; the copy shortcut there would interrupt its process instead.
    #[cfg_attr(target_os = "macos", allow(dead_code))]
    NothingSelected,
    /// Only macOS asks before an app may read a selection.
    #[cfg_attr(not(target_os = "macos"), allow(dead_code))]
    PermissionRequired,
    Text(String),
    Unavailable,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub(crate) enum SettledSelection {
    NothingSelected,
    PermissionRequired,
    Text(String),
}

/// Accessibility proves a selection but never its absence (a focused composer answers "nothing" while the page around it is highlighted); only a terminal's absence is proven.
pub(crate) fn settled_selection(observed: DirectSelection) -> Option<SettledSelection> {
    match observed {
        DirectSelection::NothingSelected => Some(SettledSelection::NothingSelected),
        DirectSelection::PermissionRequired => Some(SettledSelection::PermissionRequired),
        DirectSelection::Text(text) => Some(SettledSelection::Text(text)),
        DirectSelection::Empty | DirectSelection::Unavailable => None,
    }
}

pub(super) fn read_selected_text() -> Result<DirectSelection> {
    #[cfg(target_os = "macos")]
    return Ok(match crate::macos_accessibility::selected_text()? {
        crate::macos_accessibility::SelectedText::Empty => DirectSelection::Empty,
        crate::macos_accessibility::SelectedText::PermissionRequired => {
            DirectSelection::PermissionRequired
        }
        crate::macos_accessibility::SelectedText::Text(text) => DirectSelection::Text(text),
        crate::macos_accessibility::SelectedText::Unavailable => DirectSelection::Unavailable,
    });
    #[cfg(target_os = "windows")]
    return Ok(terminal::settled_in_terminal(
        uia_selection::selected_text(),
        focused_windows_terminal(),
    ));
    #[cfg(target_os = "linux")]
    return Ok(x11_selected_text());
    #[cfg(not(any(target_os = "macos", target_os = "windows", target_os = "linux")))]
    Ok(DirectSelection::Unavailable)
}

#[cfg(target_os = "windows")]
fn focused_windows_terminal() -> bool {
    PlatformFocusedAppProvider
        .current()
        .and_then(|focused| focused.process_name)
        .is_some_and(|name| terminal::is_windows_terminal(&name))
}

#[cfg(target_os = "linux")]
fn x11_selected_text() -> DirectSelection {
    if !crate::system_abilities::SystemAbilities::of_this_system().can_read_selections {
        return DirectSelection::Unavailable;
    }
    let focused = x11_selection::focused_selection();
    let in_terminal = focused
        .focused_pid
        .is_some_and(terminal::is_terminal_process);
    terminal::settled_in_terminal(focused.selection, in_terminal)
}

pub(super) struct PlatformClipboard;

impl PlatformClipboard {
    pub(super) fn new() -> Result<Self> {
        with_system_clipboard(|_| Ok(Self))
    }
}

impl ClipboardPort for PlatformClipboard {
    fn snapshot(&self) -> Result<ClipboardSnapshot> {
        ClipboardSnapshot::take()
    }

    fn read_text(&self) -> Result<String> {
        with_system_clipboard(|clipboard| clipboard.get_text())
    }

    fn read_format(&self, name: &str) -> Option<Vec<u8>> {
        with_system_clipboard(|clipboard| clipboard.get_buffer(name)).ok()
    }

    fn write_text(&self, text: &str) -> Result<()> {
        with_system_clipboard(|clipboard| {
            clipboard.clear()?;
            clipboard.set_text(text.to_string())
        })
    }

    fn offer_text(&self, text: &str) -> Result<Offer> {
        if let Some(offer) = Offer::promised(text) {
            return Ok(offer);
        }
        self.write_text(text)?;
        let offered = text.to_string();
        Ok(Offer::copied(move || {
            Self.read_text().is_ok_and(|current| current == offered)
        }))
    }

    fn restore(&self, snapshot: &ClipboardSnapshot) -> Result<()> {
        snapshot.put_back()
    }
}

pub(super) struct PlatformKeyboard;

impl KeyboardPort for PlatformKeyboard {
    fn copy(&self) -> Result<()> {
        crate::keystroke::send(crate::keystroke::Shortcut::Copy)
            .map_err(|error| anyhow::anyhow!(error))
    }

    fn paste(&self) -> Result<()> {
        crate::keystroke::send(crate::keystroke::Shortcut::Paste)
            .map_err(|error| anyhow::anyhow!(error))
    }
}

pub(super) struct PlatformFocus;

impl FocusPort for PlatformFocus {
    fn focused_application(&self) -> Option<String> {
        #[cfg(target_os = "linux")]
        return active_x11_window();
        #[cfg(not(target_os = "linux"))]
        let focused = PlatformFocusedAppProvider.current()?;
        #[cfg(not(target_os = "linux"))]
        Some(format!(
            "{}|{}",
            focused.bundle_id.unwrap_or_default(),
            focused.process_name.unwrap_or_default()
        ))
    }
}

#[cfg(target_os = "linux")]
fn active_x11_window() -> Option<String> {
    use x11rb::connection::Connection;
    use x11rb::protocol::xproto::{AtomEnum, ConnectionExt};

    let (connection, screen_index) = x11rb::connect(None).ok()?;
    let root = connection.setup().roots.get(screen_index)?.root;
    let atom = connection
        .intern_atom(false, b"_NET_ACTIVE_WINDOW")
        .ok()?
        .reply()
        .ok()?
        .atom;
    let window = connection
        .get_property(false, root, atom, AtomEnum::WINDOW, 0, 1)
        .ok()?
        .reply()
        .ok()?
        .value32()?
        .next()?;
    Some(format!("x11:{window}"))
}

#[cfg(test)]
mod settled_selection_tests {
    use super::*;

    #[test]
    fn an_empty_accessibility_read_leaves_the_capture_to_the_copy_shortcut() {
        assert_eq!(settled_selection(DirectSelection::Empty), None);
        assert_eq!(settled_selection(DirectSelection::Unavailable), None);
        assert_eq!(
            settled_selection(DirectSelection::Text("thread".to_owned())),
            Some(SettledSelection::Text("thread".to_owned()))
        );
        assert_eq!(
            settled_selection(DirectSelection::PermissionRequired),
            Some(SettledSelection::PermissionRequired)
        );
    }

    #[test]
    fn a_terminal_proven_empty_never_reaches_the_copy_shortcut() {
        assert_eq!(
            settled_selection(DirectSelection::NothingSelected),
            Some(SettledSelection::NothingSelected)
        );
    }
}
