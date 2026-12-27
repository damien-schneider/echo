use anyhow::Context;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{Duration, Instant};
use tauri::AppHandle;
use tauri_plugin_clipboard_manager::ClipboardExt;

use crate::keystroke::{self, Shortcut};
use crate::settings::{get_settings, PasteMethod};
use crate::system_abilities::SystemAbilities;

pub(crate) mod offer;
pub(crate) mod settlement;
pub(crate) mod snapshot;
pub(crate) mod system;
#[cfg(target_os = "windows")]
pub(crate) mod win32;
#[cfg(any(target_os = "linux", test))]
pub(crate) mod x11_transfer;

use offer::Offer;
use settlement::{settle, PasteConfidence, Settlement};
use snapshot::ClipboardSnapshot;

/// The paste is settled once — a newer dictation takes the clipboard story over from a stale task.
static PASTE_ATTEMPT: AtomicU64 = AtomicU64::new(0);
/// Lets the system announce the new clipboard before the app is asked to read it.
const CLIPBOARD_SETTLE: Duration = Duration::from_millis(50);

/// Never silent: the person would paste the dictation where they expect what they had copied.
const COPY_IS_LOST: &str = "Echo couldn’t put back what you had copied. Copy it again.";

/// A text on its way to the focused app.
pub(crate) struct Paste<Unplaced: FnOnce(String) + Send + 'static> {
    pub(crate) text: String,
    /// `None` when it could not be read, or when nothing was expected to be pasted.
    pub(crate) copied_before: Option<ClipboardSnapshot>,
    pub(crate) confidence: PasteConfidence,
    /// Runs when no app took the text, and never where the system serves no receipt.
    pub(crate) on_unplaced: Unplaced,
}

impl<Unplaced: FnOnce(String) + Send + 'static> Paste<Unplaced> {
    pub(crate) fn send(self, app_handle: &AppHandle) -> Result<(), String> {
        let method = resolved_paste_method(app_handle);
        log_paste(method, &self.text);

        #[cfg(target_os = "macos")]
        let _overlay_key_guard = crate::overlay::OverlaySyntheticKeyGuard::acquire(app_handle);

        match method {
            PasteMethod::ClipboardOnly => copy_to_clipboard(&self.text, app_handle),
            #[cfg(target_os = "linux")]
            PasteMethod::Direct => type_directly(&self.text, app_handle),
            PasteMethod::CtrlV => self.through_clipboard(app_handle, Shortcut::Paste),
            #[cfg(not(target_os = "macos"))]
            PasteMethod::ShiftInsert => self.through_clipboard(app_handle, Shortcut::ShiftInsert),
        }
    }

    /// The target app's own data request is the paste receipt; silence keeps the transcript on offer.
    fn through_clipboard(self, app_handle: &AppHandle, keys: Shortcut) -> Result<(), String> {
        let mut offer = offer_text(&self.text, app_handle)?;
        std::thread::sleep(CLIPBOARD_SETTLE);
        let keystroke = Instant::now();
        if let Err(error) = keystroke::send(keys) {
            give_back(self.copied_before.as_ref(), &self.text, app_handle);
            return Err(error);
        }

        let attempt = PASTE_ATTEMPT.fetch_add(1, Ordering::SeqCst) + 1;
        let app_handle = app_handle.clone();
        tauri::async_runtime::spawn(async move {
            let (outcome, confidence) = offer.verdict(keystroke, self.confidence).await;
            if PASTE_ATTEMPT.load(Ordering::SeqCst) != attempt {
                return;
            }
            let still_ours = offer.is_still_on_the_clipboard();
            log::info!(
                "paste settled: {outcome:?} (confidence: {confidence:?}, clipboard still ours: {still_ours})"
            );
            let handling = get_settings(&app_handle).clipboard_handling;
            match settle(outcome, confidence, handling, still_ours) {
                Settlement::RestoreOriginal => {
                    if !give_back(self.copied_before.as_ref(), &self.text, &app_handle) {
                        crate::overlay::show_warning_overlay(&app_handle, COPY_IS_LOST);
                    }
                }
                Settlement::KeepTranscript => write_or_log(&app_handle, &self.text),
                Settlement::KeepTranscriptAndOffer => {
                    write_or_log(&app_handle, &self.text);
                    (self.on_unplaced)(self.text);
                }
                Settlement::OfferOnly => (self.on_unplaced)(self.text),
                Settlement::LeaveUntouched => {}
            }
        });
        Ok(())
    }
}

/// What a paste will have to give back. A clipboard that cannot be read must not stop the dictation from landing.
pub(crate) async fn copied_before(app_handle: &AppHandle) -> Option<ClipboardSnapshot> {
    if !borrows_the_clipboard(resolved_paste_method(app_handle)) {
        return None;
    }
    tauri::async_runtime::spawn_blocking(ClipboardSnapshot::take)
        .await
        .ok()?
        .ok()
}

fn borrows_the_clipboard(method: PasteMethod) -> bool {
    match method {
        PasteMethod::ClipboardOnly => false,
        #[cfg(target_os = "linux")]
        PasteMethod::Direct => false,
        PasteMethod::CtrlV => true,
        #[cfg(not(target_os = "macos"))]
        PasteMethod::ShiftInsert => true,
    }
}

/// Whether the copy is back. Without a snapshot the transcript stays: an emptied clipboard would lose both.
fn give_back(
    copied_before: Option<&ClipboardSnapshot>,
    transcript: &str,
    app_handle: &AppHandle,
) -> bool {
    let put_back = copied_before
        .context("it could not be kept")
        .and_then(ClipboardSnapshot::put_back);
    if let Err(error) = put_back {
        log::error!("What was copied before the paste is lost: {error:#}");
        write_or_log(app_handle, transcript);
        return false;
    }
    true
}

fn offer_text(text: &str, app_handle: &AppHandle) -> Result<Offer, String> {
    if let Some(offer) = Offer::promised(text) {
        return Ok(offer);
    }
    app_handle
        .clipboard()
        .write_text(text)
        .map_err(|error| format!("Failed to write to clipboard: {error}"))?;
    let (offered, app_handle) = (text.to_string(), app_handle.clone());
    Ok(Offer::copied(move || {
        app_handle
            .clipboard()
            .read_text()
            .is_ok_and(|current| current == offered)
    }))
}

#[cfg(target_os = "linux")]
fn type_directly(text: &str, app_handle: &AppHandle) -> Result<(), String> {
    keystroke::type_text(text)?;
    if get_settings(app_handle).clipboard_handling
        == crate::settings::ClipboardHandling::CopyToClipboard
    {
        return copy_to_clipboard(text, app_handle);
    }
    Ok(())
}

fn write_or_log(app_handle: &AppHandle, text: &str) {
    if let Err(error) = app_handle.clipboard().write_text(text) {
        log::error!("Failed to settle the clipboard after a paste: {error}");
    }
}

pub fn copy_to_clipboard(text: &str, app_handle: &AppHandle) -> Result<(), String> {
    app_handle
        .clipboard()
        .write_text(text)
        .map_err(|error| format!("Failed to write to clipboard: {error}"))?;
    log::info!("Text copied to clipboard");
    Ok(())
}

/// Wayland gives no app the right to type into another: wtype loses the focus and enigo only reaches X11.
fn resolved_paste_method(app_handle: &AppHandle) -> PasteMethod {
    let method = get_settings(app_handle).paste_method;
    if !SystemAbilities::of_this_system().can_paste && method != PasteMethod::ClipboardOnly {
        log::info!("This system only lets Echo copy: paste method {method:?} → ClipboardOnly");
        return PasteMethod::ClipboardOnly;
    }
    method
}

/// Never the words: what people dictate has no place in a log file.
fn log_paste(method: PasteMethod, text: &str) {
    log::info!("paste(): method={method:?}, text_len={}", text.len());
}
