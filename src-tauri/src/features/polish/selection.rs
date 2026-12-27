use anyhow::{Context, Result};
use async_trait::async_trait;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::Instant;

mod copy_wait;
mod line_copy;

use super::policy::validate_polish_input;
use super::transform::{transform, Framing, TransformRequest};
use crate::clipboard::offer::Offer;
use crate::clipboard::settlement::{PasteConfidence, PasteOutcome};
use crate::clipboard::snapshot::ClipboardSnapshot;
use crate::settings::Instruction;
use copy_wait::copy_poll_delays;
use line_copy::{copied_line_without_selection, ZED_COPY_METADATA};

const MAX_POLISH_TOKENS: usize = 1_500;

pub(super) trait ClipboardPort: Send + Sync {
    fn snapshot(&self) -> Result<ClipboardSnapshot>;
    fn read_text(&self) -> Result<String>;
    fn read_format(&self, name: &str) -> Option<Vec<u8>>;
    fn write_text(&self, text: &str) -> Result<()>;
    /// Puts the text out for one paste, with a receipt wherever the system can serve one.
    fn offer_text(&self, text: &str) -> Result<Offer>;
    fn restore(&self, snapshot: &ClipboardSnapshot) -> Result<()>;
}

pub(super) trait KeyboardPort: Send + Sync {
    fn copy(&self) -> Result<()>;
    fn paste(&self) -> Result<()>;
}

pub(super) trait FocusPort: Send + Sync {
    fn focused_application(&self) -> Option<String>;
}

// async_trait's expansion adds a #[must_use] clippy flags as redundant.
#[allow(clippy::double_must_use)]
#[async_trait]
pub(super) trait InferencePort: Send + Sync {
    async fn token_count(&self, text: &str) -> Result<usize>;
    async fn complete(&self, request: &TransformRequest) -> Result<String>;
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(crate) enum SelectionMode {
    ReplaceSelection,
    ClipboardOnly,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub(super) enum PolishOutcome {
    Replaced,
    Copied,
    Unchanged,
    NoSelection,
}

pub(super) struct CapturedPolishInput {
    text: String,
    focused_application: Option<String>,
    mode: SelectionMode,
}

impl CapturedPolishInput {
    pub(super) fn new(
        text: String,
        focused_application: Option<String>,
        mode: SelectionMode,
    ) -> Result<Self> {
        validate_polish_input(&text)?;
        Ok(Self {
            text,
            focused_application,
            mode,
        })
    }
}

#[derive(Default)]
pub(super) struct CancellationClock {
    generation: AtomicU64,
    commit_gate: Mutex<()>,
}

impl CancellationClock {
    pub(super) fn begin(&self) -> u64 {
        let _guard = self.commit_gate.lock().ok();
        self.generation.fetch_add(1, Ordering::SeqCst) + 1
    }

    pub(super) fn cancel(&self) {
        let _guard = self.commit_gate.lock().ok();
        self.generation.fetch_add(1, Ordering::SeqCst);
    }

    fn is_current(&self, generation: u64) -> bool {
        self.generation.load(Ordering::SeqCst) == generation
    }

    fn commit_if_current<T>(
        &self,
        generation: u64,
        operation: impl FnOnce() -> Result<T>,
    ) -> Result<T> {
        let _guard = self
            .commit_gate
            .lock()
            .map_err(|_| anyhow::anyhow!("Polish commit lock is poisoned"))?;
        if !self.is_current(generation) {
            anyhow::bail!("Polish request was cancelled");
        }
        operation()
    }
}

pub(super) struct PolishTransactionPorts {
    pub(super) clipboard: Arc<dyn ClipboardPort>,
    pub(super) clipboard_access: Arc<tokio::sync::Mutex<()>>,
    pub(super) keyboard: Arc<dyn KeyboardPort>,
    pub(super) focus: Arc<dyn FocusPort>,
    pub(super) cancellation: Arc<CancellationClock>,
}

pub(super) struct PolishTransaction {
    ports: PolishTransactionPorts,
}

impl PolishTransaction {
    pub(super) fn new(ports: PolishTransactionPorts) -> Self {
        Self { ports }
    }

    pub(super) fn focused_application(&self) -> Option<String> {
        self.ports.focus.focused_application()
    }

    pub(super) async fn capture_text(
        &self,
        mode: SelectionMode,
        generation: u64,
    ) -> Result<Option<String>> {
        self.ensure_current(generation)?;
        let input = match mode {
            SelectionMode::ReplaceSelection => match self.capture_selection(generation).await? {
                Some(input) => input,
                None => return Ok(None),
            },
            SelectionMode::ClipboardOnly => {
                let _clipboard_guard = self.ports.clipboard_access.lock().await;
                self.ports.clipboard.read_text()?
            }
        };
        if input.trim().is_empty() {
            return Ok(None);
        }
        Ok(Some(input))
    }

    pub(super) async fn complete(
        &self,
        captured: CapturedPolishInput,
        generation: u64,
        instruction: &Instruction,
        inference: &dyn InferencePort,
    ) -> Result<PolishOutcome> {
        self.ensure_current(generation)?;
        if inference.token_count(&captured.text).await? > MAX_POLISH_TOKENS {
            anyhow::bail!("Selection exceeds {MAX_POLISH_TOKENS} tokens");
        }
        self.ensure_current(generation)?;
        let output = transform(
            inference,
            &captured.text,
            instruction,
            Framing::Selection,
        )
        .await
        .context(
            "Original text kept because Polish could not preserve it safely. Try a shorter selection.",
        )?;
        self.ensure_current(generation)?;
        if captured.text == output {
            return Ok(PolishOutcome::Unchanged);
        }
        if captured.mode == SelectionMode::ClipboardOnly {
            let _clipboard_guard = self.ports.clipboard_access.lock().await;
            self.ports.clipboard.write_text(&output)?;
            return Ok(PolishOutcome::Copied);
        }
        if captured.focused_application.is_none()
            || captured.focused_application != self.ports.focus.focused_application()
        {
            anyhow::bail!("Focused application changed while polishing");
        }
        self.paste_and_restore(&output, generation).await
    }

    async fn capture_selection(&self, generation: u64) -> Result<Option<String>> {
        let _clipboard_guard = self.ports.clipboard_access.lock().await;
        let original = self.ports.clipboard.snapshot()?;
        let marker = format!("echo-selection-{generation}");
        let started = self
            .ports
            .clipboard
            .write_text(&marker)
            .and_then(|()| self.ports.keyboard.copy());
        if let Err(error) = started {
            self.restore_best_effort(&original);
            return Err(error);
        }
        let selected = self.poll_for_selection(&marker, generation).await;
        self.restore_best_effort(&original);
        selected
    }

    /// A failed read means "not yet" — the copied app holds the pasteboard mid-write.
    async fn poll_for_selection(&self, marker: &str, generation: u64) -> Result<Option<String>> {
        for delay in copy_poll_delays() {
            self.ensure_current(generation)?;
            if let Ok(selected) = self.ports.clipboard.read_text() {
                if selected != marker {
                    let line_without_selection = self
                        .ports
                        .clipboard
                        .read_format(ZED_COPY_METADATA)
                        .is_some_and(|metadata| copied_line_without_selection(&metadata));
                    return Ok((!line_without_selection).then_some(selected));
                }
            }
            tokio::time::sleep(delay).await;
        }
        Ok(None)
    }

    /// Restore is cleanup — a refused pasteboard must not cost the polish nor mask the real error.
    fn restore_best_effort(&self, snapshot: &ClipboardSnapshot) {
        if let Err(error) = self.ports.clipboard.restore(snapshot) {
            log::warn!("Could not restore the clipboard after selection capture: {error:#}");
        }
    }

    /// Nobody reading the text means nobody pasted it, as in X11 terminals, so it stays there to be pasted by hand.
    async fn paste_and_restore(&self, output: &str, generation: u64) -> Result<PolishOutcome> {
        self.ensure_current(generation)?;
        let _clipboard_guard = self.ports.clipboard_access.lock().await;
        let copied_before = self.ports.clipboard.snapshot()?;
        let (mut offer, keystroke) =
            self.ports.cancellation.commit_if_current(generation, || {
                let offer = self.ports.clipboard.offer_text(output)?;
                let keystroke = Instant::now();
                self.ports
                    .keyboard
                    .paste()
                    .inspect_err(|_| self.restore_best_effort(&copied_before))?;
                Ok((offer, keystroke))
            })?;
        let (outcome, _) = offer.verdict(keystroke, PasteConfidence::FluentApp).await;
        let still_ours = offer.is_still_on_the_clipboard();
        match outcome {
            PasteOutcome::Consumed if still_ours => {
                self.restore_best_effort(&copied_before);
                Ok(PolishOutcome::Replaced)
            }
            PasteOutcome::Consumed => Ok(PolishOutcome::Replaced),
            PasteOutcome::EatenByWatcher | PasteOutcome::Unconsumed if still_ours => {
                self.ports.clipboard.write_text(output)?;
                Ok(PolishOutcome::Copied)
            }
            _ => anyhow::bail!("Something else was copied before the polished text landed"),
        }
    }

    fn ensure_current(&self, generation: u64) -> Result<()> {
        if !self.ports.cancellation.is_current(generation) {
            anyhow::bail!("Polish request was cancelled");
        }
        Ok(())
    }
}

#[cfg(test)]
#[path = "selection_tests.rs"]
mod tests;
