use anyhow::Result;
use clipboard_rs::{Clipboard, ClipboardContent};
use std::time::Instant;

use super::super::system::with_system_clipboard;
use super::super::x11_transfer::selection_reader::SelectionReader;
use super::format_rules::{fits_one_x11_reply, is_readable_target};
use super::{readable_formats, ClipboardItem};

pub(super) fn copied_items(deadline: Instant) -> Result<Vec<ClipboardItem>> {
    let clipboard = SelectionReader::open("CLIPBOARD")?;
    if !clipboard.has_an_owner()? {
        return Ok(Vec::new());
    }
    let transfer = clipboard.transfer_until(deadline)?;
    let names = clipboard.offered_names(&transfer)?;
    let formats = readable_formats(
        names.into_iter().filter(|name| is_readable_target(name)),
        deadline,
        |name| {
            let bytes = clipboard.bytes_as(name, &transfer)?;
            Ok(bytes.filter(|bytes| fits_one_x11_reply(bytes)))
        },
    )?;
    Ok(vec![formats])
}

pub(super) fn copy_items(items: &[ClipboardItem]) -> Result<()> {
    let contents: Vec<_> = items
        .iter()
        .flatten()
        .map(|format| ClipboardContent::Other(format.name.clone(), format.data.clone()))
        .collect();
    with_system_clipboard(|clipboard| {
        if contents.is_empty() {
            return clipboard.clear();
        }
        clipboard.set(contents)
    })
}
