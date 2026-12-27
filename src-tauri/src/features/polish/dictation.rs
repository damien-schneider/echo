use anyhow::{bail, Context, Result};
use serde::{Deserialize, Serialize};
use std::future::Future;
use std::sync::{Arc, LazyLock};
use std::time::Instant;
use tokio::sync::watch;

use super::manager::PolishManager;
use super::policy::validate_polish_input;
use super::transform::{transform, Framing};
use crate::model_pass::MODEL_PASS_BUDGET;
use crate::settings::{get_settings, Instruction, PolishLevel};

#[derive(Debug, Serialize)]
pub(crate) struct DictationRewrite {
    pub(crate) text: String,
    pub(crate) prompt_name: String,
}

impl PolishManager {
    pub(crate) async fn rewrite_dictation(&self, text: &str) -> Result<Option<DictationRewrite>> {
        let Some(prompt) = get_settings(&self.app).dictation_rewrite_prompt() else {
            return Ok(None);
        };
        let runtime = self
            .prepared_runtime()
            .await
            .context("Failed to prepare the local model for the dictation rewrite")?;
        let text = transform(&*runtime, text, &prompt.instruction, Framing::Speech).await?;
        Ok(Some(DictationRewrite {
            text,
            prompt_name: prompt.name,
        }))
    }
}

/// `None` means no dictation prompt is set: the raw transcript is the result.
#[tauri::command]
pub(crate) async fn rewrite_dictation(
    manager: tauri::State<'_, Arc<PolishManager>>,
    text: String,
) -> Result<Option<DictationRewrite>, String> {
    tokio::time::timeout(MODEL_PASS_BUDGET, manager.rewrite_dictation(&text))
        .await
        .map_err(|_| "Dictation rewrite timed out".to_string())?
        .map_err(|error| format!("{error:#}"))
}

/// A prompt as its editor shows it, saved or not, and the text to try it on.
#[derive(Debug, Deserialize)]
pub(crate) struct PromptDraft {
    /// Set for a built-in: its own request and guards run, not its wording as a custom prompt.
    level: Option<PolishLevel>,
    instruction: String,
    text: String,
    framing: Framing,
}

impl PromptDraft {
    fn checked_instruction(&self) -> Result<Instruction> {
        validate_polish_input(&self.text)?;
        if let Some(level) = self.level {
            return Ok(Instruction::Builtin(level));
        }
        let instruction = self.instruction.trim();
        if instruction.is_empty() {
            bail!("The prompt has no instruction");
        }
        Ok(Instruction::Custom(instruction.to_string()))
    }
}

#[derive(Debug, Serialize)]
pub(crate) struct PromptTry {
    text: String,
    elapsed_ms: u128,
}

/// Counts the tries: the local model runs one at a time, so a newer one ends the one before.
struct Tries(watch::Sender<u64>);

static TRIES: LazyLock<Tries> = LazyLock::new(|| Tries(watch::Sender::new(0)));

impl Tries {
    fn begin(&self) -> u64 {
        let mut turn = 0;
        self.0.send_modify(|latest| {
            *latest += 1;
            turn = *latest;
        });
        turn
    }

    /// `None` once a newer try began: dropping the work closes its request, which stops the model.
    async fn unless_replaced<T>(
        &self,
        turn: u64,
        work: impl Future<Output = Result<T>>,
    ) -> Result<Option<T>> {
        let mut latest = self.0.subscribe();
        tokio::select! {
            biased;
            _ = latest.wait_for(|latest| *latest != turn) => Ok(None),
            done = work => done.map(Some),
        }
    }
}

impl PolishManager {
    async fn try_prompt(&self, draft: &PromptDraft, turn: u64) -> Result<Option<PromptTry>> {
        let instruction = draft.checked_instruction()?;
        // never dropped halfway: the model's status would stay on Loading
        let runtime = self
            .prepared_runtime()
            .await
            .context("Failed to prepare the local model")?;
        let started = Instant::now();
        let text = TRIES
            .unless_replaced(
                turn,
                transform(&*runtime, &draft.text, &instruction, draft.framing),
            )
            .await?;
        Ok(text.map(|text| PromptTry {
            text,
            elapsed_ms: started.elapsed().as_millis(),
        }))
    }
}

/// Runs a draft the way Polish or dictation would. Without a draft, it only stops the try in progress.
#[tauri::command]
pub(crate) async fn try_prompt(
    manager: tauri::State<'_, Arc<PolishManager>>,
    draft: Option<PromptDraft>,
) -> Result<Option<PromptTry>, String> {
    let turn = TRIES.begin();
    let Some(draft) = draft else {
        return Ok(None);
    };
    manager
        .try_prompt(&draft, turn)
        .await
        .map_err(|error| format!("{error:#}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn draft(level: Option<PolishLevel>, instruction: &str, text: &str) -> PromptDraft {
        PromptDraft {
            level,
            instruction: instruction.to_string(),
            text: text.to_string(),
            framing: Framing::Selection,
        }
    }

    #[tokio::test]
    async fn a_newer_try_ends_the_one_before_it() {
        let tries = Tries(watch::Sender::new(0));
        let first = tries.begin();
        let endless = tries.unless_replaced(first, std::future::pending::<Result<String>>());

        let (stopped, second) = tokio::join!(endless, async { tries.begin() });
        let answer = tries.unless_replaced(second, async { Ok("Bonjour") }).await;

        assert_eq!(stopped.unwrap(), None);
        assert_eq!(answer.unwrap(), Some("Bonjour"));
    }

    #[tokio::test]
    async fn a_try_stopped_while_the_model_loads_never_reaches_it() {
        let tries = Tries(watch::Sender::new(0));
        let turn = tries.begin();
        tries.begin();

        let answer = tries
            .unless_replaced(turn, async { Ok("too late") })
            .await
            .unwrap();

        assert_eq!(answer, None);
    }

    #[test]
    fn a_built_in_is_tried_as_polish_runs_it_and_a_draft_by_its_own_words() {
        let correct = draft(Some(PolishLevel::Correct), "Fix only errors.", "Hi");
        let own = draft(None, " Translate it. ", "Hi");

        assert_eq!(
            correct.checked_instruction().unwrap(),
            Instruction::Builtin(PolishLevel::Correct)
        );
        assert_eq!(
            own.checked_instruction().unwrap(),
            Instruction::Custom("Translate it.".to_string())
        );
    }

    #[test]
    fn a_try_refuses_what_polish_would_refuse() {
        assert!(draft(None, " ", "Hi").checked_instruction().is_err());
        assert!(draft(None, "Fix it.", " ").checked_instruction().is_err());
        assert!(draft(None, "Fix it.", &"a".repeat(4_001))
            .checked_instruction()
            .is_err());
    }
}
