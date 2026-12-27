use std::time::{Duration, Instant};
use tokio::sync::oneshot;

use super::settlement::{weigh, OfferEnd, PasteConfidence, PasteOutcome};
use crate::paste_promise::{self, Receipt};

const CONSUMPTION_WINDOW: Duration = Duration::from_millis(800);
/// Apps may read the pasteboard more than once while pasting; the text stays put meanwhile.
const REREAD_GRACE: Duration = Duration::from_millis(200);

/// Text put on the clipboard for a single paste.
pub(crate) struct Offer {
    receipt: Option<oneshot::Receiver<Receipt>>,
    still_there: Box<dyn Fn() -> bool + Send + Sync>,
}

impl Offer {
    /// `None` where the system serves no receipt: the text then goes out as an ordinary copy.
    pub(crate) fn promised(text: &str) -> Option<Self> {
        let promise = paste_promise::promise(text)?;
        Some(Self {
            receipt: Some(promise.consumed),
            still_there: Box::new(move || paste_promise::generation() == promise.generation),
        })
    }

    pub(crate) fn copied(still_there: impl Fn() -> bool + Send + Sync + 'static) -> Self {
        Self {
            receipt: None,
            still_there: Box::new(still_there),
        }
    }

    #[cfg(test)]
    pub(crate) fn watched_by_test(
        receipt: oneshot::Receiver<Receipt>,
        still_there: impl Fn() -> bool + Send + Sync + 'static,
    ) -> Self {
        Self {
            receipt: Some(receipt),
            still_there: Box::new(still_there),
        }
    }

    /// Resolves once the app had its time to read the text, or lost its chance to.
    pub(crate) async fn verdict(
        &mut self,
        keystroke: Instant,
        confidence: PasteConfidence,
    ) -> (PasteOutcome, PasteConfidence) {
        weigh(self.end().await, keystroke, confidence)
    }

    async fn end(&mut self) -> OfferEnd {
        let Some(receipt) = self.receipt.take() else {
            tokio::time::sleep(CONSUMPTION_WINDOW).await;
            return OfferEnd::Unwatched;
        };
        match tokio::time::timeout(CONSUMPTION_WINDOW, receipt).await {
            Ok(Ok(receipt)) => {
                tokio::time::sleep(REREAD_GRACE).await;
                OfferEnd::Fetched(receipt)
            }
            Ok(Err(_)) => OfferEnd::Dropped,
            Err(_) => OfferEnd::Silent,
        }
    }

    /// False once something else was copied, which is then never Echo's to overwrite.
    pub(crate) fn is_still_on_the_clipboard(&self) -> bool {
        (self.still_there)()
    }
}
