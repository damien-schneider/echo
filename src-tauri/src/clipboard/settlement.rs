//! Judges a paste from the only sign it leaves, then says what the clipboard should hold.

use crate::paste_promise::{Fetcher, Receipt};
use crate::settings::ClipboardHandling;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum PasteOutcome {
    /// The data was requested after the synthetic Cmd+V — the only receipt a paste gets.
    Consumed,
    /// A clipboard watcher took the single read before the keystroke, hiding the real paste.
    EatenByWatcher,
    /// Nobody asked within the window.
    Unconsumed,
    /// Something else took the pasteboard over before anyone pasted.
    ClipboardReplaced,
}

/// How far a fetch of the promised transcript counts as a receipt, ordered from none to full.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub(crate) enum PasteConfidence {
    /// Nothing vouches for the paste — a fetch may be a read-and-drop (Finder, focusless Electron).
    Unvouched,
    /// Known paste-fluent app (terminal class), or the fetch named a text-only format.
    FluentApp,
    /// A text element demonstrably holds the focus.
    AffirmedCaret,
}

/// How the text offered for a paste ended, whatever the platform that served it.
#[derive(Clone, Copy, Debug)]
pub(crate) enum OfferEnd {
    Fetched(Receipt),
    /// The clipboard was taken over before anyone pasted.
    Dropped,
    /// Nobody asked within the window.
    Silent,
    /// The system serves no receipt, so the paste had its time and is trusted.
    Unwatched,
}

pub(crate) fn weigh(
    end: OfferEnd,
    keystroke: std::time::Instant,
    confidence: PasteConfidence,
) -> (PasteOutcome, PasteConfidence) {
    match end {
        OfferEnd::Fetched(receipt) if receipt.at < keystroke => {
            (PasteOutcome::EatenByWatcher, confidence)
        }
        OfferEnd::Fetched(Receipt {
            by: Fetcher::Unknown,
            ..
        }) => (PasteOutcome::Consumed, confidence),
        OfferEnd::Fetched(_) | OfferEnd::Unwatched => (
            PasteOutcome::Consumed,
            confidence.max(PasteConfidence::FluentApp),
        ),
        OfferEnd::Dropped => (PasteOutcome::ClipboardReplaced, confidence),
        OfferEnd::Silent => (PasteOutcome::Unconsumed, confidence),
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum Settlement {
    RestoreOriginal,
    KeepTranscript,
    KeepTranscriptAndOffer,
    OfferOnly,
    LeaveUntouched,
}

/// An affirmed caret reads a mute receipt as a slow paste; an unvouched read never counts as one.
pub(crate) fn settle(
    outcome: PasteOutcome,
    confidence: PasteConfidence,
    handling: ClipboardHandling,
    clipboard_is_still_ours: bool,
) -> Settlement {
    match outcome {
        PasteOutcome::Consumed if confidence == PasteConfidence::Unvouched => {
            if clipboard_is_still_ours {
                Settlement::KeepTranscriptAndOffer
            } else {
                Settlement::OfferOnly
            }
        }
        PasteOutcome::Consumed if !clipboard_is_still_ours => Settlement::LeaveUntouched,
        PasteOutcome::Consumed if handling == ClipboardHandling::CopyToClipboard => {
            Settlement::KeepTranscript
        }
        PasteOutcome::Consumed => Settlement::RestoreOriginal,
        PasteOutcome::EatenByWatcher | PasteOutcome::Unconsumed
            if confidence == PasteConfidence::AffirmedCaret =>
        {
            if clipboard_is_still_ours {
                Settlement::KeepTranscript
            } else {
                Settlement::LeaveUntouched
            }
        }
        PasteOutcome::EatenByWatcher | PasteOutcome::Unconsumed if clipboard_is_still_ours => {
            Settlement::KeepTranscriptAndOffer
        }
        PasteOutcome::EatenByWatcher | PasteOutcome::Unconsumed => Settlement::OfferOnly,
        PasteOutcome::ClipboardReplaced if confidence == PasteConfidence::AffirmedCaret => {
            Settlement::LeaveUntouched
        }
        PasteOutcome::ClipboardReplaced => Settlement::OfferOnly,
    }
}

#[cfg(test)]
mod tests;
