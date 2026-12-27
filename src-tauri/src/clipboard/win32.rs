//! The raw Windows clipboard, for what a clipboard library cannot do: promise text and keep every format.

use std::time::Duration;
use windows::core::Result;
use windows::Win32::Foundation::{GlobalFree, HANDLE, HGLOBAL, HWND};
use windows::Win32::System::DataExchange::{CloseClipboard, OpenClipboard, SetClipboardData};
use windows::Win32::System::Memory::{GlobalAlloc, GlobalLock, GlobalUnlock, GMEM_MOVEABLE};

const OPEN_ATTEMPTS: u32 = 10;
const OPEN_PAUSE: Duration = Duration::from_millis(20);

/// Closes on drop: a clipboard left open blocks copy and paste in every app.
pub(crate) struct OpenedClipboard(());

impl OpenedClipboard {
    /// Clipboard managers hold the clipboard for a moment after every copy, so one refusal is not an answer.
    pub(crate) fn open(owner: Option<HWND>) -> Result<Self> {
        for _ in 1..OPEN_ATTEMPTS {
            if unsafe { OpenClipboard(owner) }.is_ok() {
                return Ok(Self(()));
            }
            std::thread::sleep(OPEN_PAUSE);
        }
        unsafe { OpenClipboard(owner) }.map(|()| Self(()))
    }
}

impl Drop for OpenedClipboard {
    fn drop(&mut self) {
        let _ = unsafe { CloseClipboard() };
    }
}

/// The system owns the memory once it takes it, and leaves it to Echo when it refuses.
pub(crate) fn hand_over(format: u32, bytes: &[u8]) -> Result<()> {
    let memory = moveable_copy(bytes)?;
    unsafe { SetClipboardData(format, Some(HANDLE(memory.0))) }
        .map(drop)
        .inspect_err(|_| {
            unsafe { GlobalFree(Some(memory)) }.ok();
        })
}

/// Clipboard data must live in moveable global memory.
fn moveable_copy(bytes: &[u8]) -> Result<HGLOBAL> {
    let memory = unsafe { GlobalAlloc(GMEM_MOVEABLE, bytes.len()) }?;
    let target = unsafe { GlobalLock(memory) };
    if target.is_null() {
        let refused = windows::core::Error::from_win32();
        unsafe { GlobalFree(Some(memory)) }.ok();
        return Err(refused);
    }
    unsafe { std::ptr::copy_nonoverlapping(bytes.as_ptr(), target.cast::<u8>(), bytes.len()) };
    let _ = unsafe { GlobalUnlock(memory) };
    Ok(memory)
}
