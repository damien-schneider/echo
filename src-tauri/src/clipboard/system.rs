use anyhow::{anyhow, Result};
use clipboard_rs::ClipboardContext;
use std::sync::Mutex;

/// One connection for the whole process: on X11 each one keeps its own thread alive until Echo quits.
static SYSTEM_CLIPBOARD: Mutex<Option<ClipboardContext>> = Mutex::new(None);

pub(crate) fn with_system_clipboard<T>(
    operation: impl FnOnce(&ClipboardContext) -> clipboard_rs::common::Result<T>,
) -> Result<T> {
    let mut shared = SYSTEM_CLIPBOARD
        .lock()
        .map_err(|_| anyhow!("Clipboard lock is poisoned"))?;
    let clipboard = match &mut *shared {
        Some(clipboard) => clipboard,
        unopened => unopened.insert(ClipboardContext::new().map_err(|error| anyhow!("{error}"))?),
    };
    operation(clipboard).map_err(|error| anyhow!("{error}"))
}
