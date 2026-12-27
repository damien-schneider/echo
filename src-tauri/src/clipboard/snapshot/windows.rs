use anyhow::{ensure, Result};
use std::time::Instant;
use windows::Win32::Foundation::{HGLOBAL, LPARAM, WPARAM};
use windows::Win32::System::DataExchange::{
    EmptyClipboard, EnumClipboardFormats, GetClipboardData, GetClipboardFormatNameW,
    GetClipboardOwner,
};
use windows::Win32::System::Memory::{GlobalLock, GlobalSize, GlobalUnlock};
use windows::Win32::UI::WindowsAndMessaging::{SendMessageTimeoutW, SMTO_ABORTIFHUNG, WM_NULL};

use super::super::win32::{hand_over, OpenedClipboard};
use super::format_rules::holds_plain_bytes;
use super::{readable_formats, ClipboardItem};

const OWNER_PATIENCE_MS: u32 = 250;

/// Giving up between two formats closes the clipboard, so a slow app blocks copy and paste for one format at most.
pub(super) fn copied_items(deadline: Instant) -> Result<Vec<ClipboardItem>> {
    ensure!(
        owner_answers(),
        "the app it was copied from does not answer"
    );
    let _opened = OpenedClipboard::open(None)?;
    let formats = readable_formats(
        offered_formats().map(|format| format.to_string()),
        deadline,
        |number| {
            let format = number.parse()?;
            Ok(holds_plain_bytes(format, &registered_name(format))
                .then(|| bytes_of(format))
                .flatten())
        },
    )?;
    Ok(vec![formats])
}

/// Asked before the clipboard is opened: a hung app would keep it open, and nothing could be copied anywhere until it woke up.
fn owner_answers() -> bool {
    let Ok(owner) = (unsafe { GetClipboardOwner() }) else {
        return true;
    };
    let answer = unsafe {
        SendMessageTimeoutW(
            owner,
            WM_NULL,
            WPARAM(0),
            LPARAM(0),
            SMTO_ABORTIFHUNG,
            OWNER_PATIENCE_MS,
            None,
        )
    };
    answer.0 != 0
}

pub(super) fn copy_items(items: &[ClipboardItem]) -> Result<()> {
    let _opened = OpenedClipboard::open(None)?;
    unsafe { EmptyClipboard() }?;
    for format in items.iter().flatten() {
        if let Err(error) = hand_over(format.name.parse()?, &format.data) {
            log::warn!("Windows refused clipboard format {}: {error}", format.name);
        }
    }
    Ok(())
}

fn offered_formats() -> impl Iterator<Item = u32> {
    let next =
        |format: u32| Some(unsafe { EnumClipboardFormats(format) }).filter(|next| *next != 0);
    std::iter::successors(next(0), move |format| next(*format))
}

fn registered_name(format: u32) -> String {
    let mut name = [0u16; 256];
    let length = unsafe { GetClipboardFormatNameW(format, &mut name) };
    String::from_utf16_lossy(&name[..usize::try_from(length).unwrap_or_default()])
}

/// Asking for a format makes its app render it, and the memory stays owned by the clipboard.
fn bytes_of(format: u32) -> Option<Vec<u8>> {
    let memory = HGLOBAL(unsafe { GetClipboardData(format) }.ok()?.0);
    let length = unsafe { GlobalSize(memory) };
    let start = unsafe { GlobalLock(memory) };
    if start.is_null() {
        return None;
    }
    let bytes = unsafe { std::slice::from_raw_parts(start.cast::<u8>(), length) }.to_vec();
    let _ = unsafe { GlobalUnlock(memory) };
    Some(bytes)
}
