/// Pins each way a receipt can come back, since that is where a paste is told from a manager.
mod receipts {
    use super::super::{weigh, OfferEnd, PasteConfidence, PasteOutcome};
    use crate::paste_promise::{Fetcher, Receipt};
    use std::time::{Duration, Instant};

    fn fetched(by: Fetcher, after_keystroke: bool) -> (OfferEnd, Instant) {
        let keystroke = Instant::now();
        let at = if after_keystroke {
            keystroke + Duration::from_millis(20)
        } else {
            keystroke - Duration::from_millis(20)
        };
        (OfferEnd::Fetched(Receipt { at, by }), keystroke)
    }

    /// The focused app's fetch outweighs anything guessed about the app beforehand.
    #[test]
    fn a_fetch_by_the_focused_client_vouches_for_itself() {
        let (end, keystroke) = fetched(Fetcher::Focused, true);
        assert_eq!(
            weigh(end, keystroke, PasteConfidence::Unvouched),
            (PasteOutcome::Consumed, PasteConfidence::FluentApp)
        );
    }

    #[test]
    fn an_anonymous_fetch_counts_only_after_the_keystroke() {
        let (early, keystroke) = fetched(Fetcher::Unknown, false);
        assert_eq!(
            weigh(early, keystroke, PasteConfidence::FluentApp).0,
            PasteOutcome::EatenByWatcher
        );
        let (late, keystroke) = fetched(Fetcher::Unknown, true);
        assert_eq!(
            weigh(late, keystroke, PasteConfidence::FluentApp),
            (PasteOutcome::Consumed, PasteConfidence::FluentApp)
        );
    }

    /// Without this a system that serves no receipt would hold every dictation out as missed.
    #[test]
    fn a_paste_no_system_can_watch_is_trusted() {
        assert_eq!(
            weigh(
                OfferEnd::Unwatched,
                Instant::now(),
                PasteConfidence::Unvouched
            ),
            (PasteOutcome::Consumed, PasteConfidence::FluentApp)
        );
    }

    #[test]
    fn silence_and_a_lost_clipboard_speak_for_themselves() {
        let keystroke = Instant::now();
        assert_eq!(
            weigh(OfferEnd::Silent, keystroke, PasteConfidence::Unvouched).0,
            PasteOutcome::Unconsumed
        );
        assert_eq!(
            weigh(OfferEnd::Dropped, keystroke, PasteConfidence::Unvouched).0,
            PasteOutcome::ClipboardReplaced
        );
    }
}

mod settlement {
    use super::super::{settle, PasteConfidence, PasteOutcome, Settlement};
    use crate::settings::ClipboardHandling;

    const AFFIRMED: PasteConfidence = PasteConfidence::AffirmedCaret;
    const FLUENT: PasteConfidence = PasteConfidence::FluentApp;
    const UNVOUCHED: PasteConfidence = PasteConfidence::Unvouched;

    #[test]
    fn a_consumed_paste_in_a_fluent_app_gives_the_clipboard_back() {
        assert_eq!(
            settle(
                PasteOutcome::Consumed,
                FLUENT,
                ClipboardHandling::DontModify,
                true
            ),
            Settlement::RestoreOriginal
        );
    }

    #[test]
    fn a_consumed_paste_keeps_the_transcript_when_the_user_asked_for_it() {
        assert_eq!(
            settle(
                PasteOutcome::Consumed,
                FLUENT,
                ClipboardHandling::CopyToClipboard,
                true
            ),
            Settlement::KeepTranscript
        );
    }

    /// Finder and focusless Electron windows read on Cmd+V while inserting nothing.
    #[test]
    fn an_unvouched_read_never_counts_as_a_paste() {
        assert_eq!(
            settle(
                PasteOutcome::Consumed,
                UNVOUCHED,
                ClipboardHandling::DontModify,
                true
            ),
            Settlement::KeepTranscriptAndOffer
        );
    }

    #[test]
    fn a_paste_nobody_took_leaves_the_transcript_in_reach_and_offers_it() {
        for confidence in [FLUENT, UNVOUCHED] {
            assert_eq!(
                settle(
                    PasteOutcome::Unconsumed,
                    confidence,
                    ClipboardHandling::DontModify,
                    true
                ),
                Settlement::KeepTranscriptAndOffer
            );
        }
    }

    /// A pre-keystroke watcher read proves nothing about the paste.
    #[test]
    fn a_receipt_eaten_by_a_watcher_never_counts_as_a_paste() {
        for confidence in [FLUENT, UNVOUCHED] {
            assert_eq!(
                settle(
                    PasteOutcome::EatenByWatcher,
                    confidence,
                    ClipboardHandling::DontModify,
                    true
                ),
                Settlement::KeepTranscriptAndOffer
            );
        }
    }

    /// The transcript stays on the clipboard so even a late paste still lands it.
    #[test]
    fn an_affirmed_caret_holds_the_card_back_and_keeps_the_transcript_in_reach() {
        for outcome in [PasteOutcome::Unconsumed, PasteOutcome::EatenByWatcher] {
            assert_eq!(
                settle(outcome, AFFIRMED, ClipboardHandling::DontModify, true),
                Settlement::KeepTranscript
            );
        }
        assert_eq!(
            settle(
                PasteOutcome::ClipboardReplaced,
                AFFIRMED,
                ClipboardHandling::DontModify,
                true
            ),
            Settlement::LeaveUntouched
        );
    }

    /// The user copied something themselves — their clipboard is not Echo's to touch any more.
    #[test]
    fn a_clipboard_the_user_took_back_is_never_overwritten() {
        assert_eq!(
            settle(
                PasteOutcome::Consumed,
                FLUENT,
                ClipboardHandling::DontModify,
                false
            ),
            Settlement::LeaveUntouched
        );
        assert_eq!(
            settle(
                PasteOutcome::Consumed,
                UNVOUCHED,
                ClipboardHandling::DontModify,
                false
            ),
            Settlement::OfferOnly
        );
        assert_eq!(
            settle(
                PasteOutcome::Unconsumed,
                UNVOUCHED,
                ClipboardHandling::DontModify,
                false
            ),
            Settlement::OfferOnly
        );
        assert_eq!(
            settle(
                PasteOutcome::ClipboardReplaced,
                UNVOUCHED,
                ClipboardHandling::DontModify,
                true
            ),
            Settlement::OfferOnly
        );
    }
}
