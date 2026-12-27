use anyhow::{bail, Context, Result};
use serde::Serialize;

use super::platform::DirectSelection;
use super::runtime::PolishRuntime;
use super::transform::variables::{PromptValues, CLIPBOARD_SYSTEM};
use super::BundledChatMessage;

const CHAT_TOO_LONG: &str =
    "This conversation is too long for the local model. Start a new chat with a shorter message or selection.";

/// Half the input budget: the rest carries the instructions and the conversation.
fn max_chat_context_characters() -> usize {
    PolishRuntime::input_char_budget() / 2
}

/// The chat instructions, their guidance on the selection and the findings, and an active prompt.
const INSTRUCTION_CHARACTERS: usize = 2_000;

/// What tools may hand the model without pushing the question itself out of the request.
pub(crate) fn room_for_findings(question: &str, selection: Option<&str>) -> usize {
    let read_of_selection = selection
        .map_or(0, |text| text.chars().count())
        .min(max_chat_context_characters());
    let taken = question.chars().count() + read_of_selection + INSTRUCTION_CHARACTERS;
    PolishRuntime::input_char_budget().saturating_sub(taken)
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub(crate) enum ChatContextSource {
    Clipboard,
    Selection,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub(crate) struct ChatTextContext {
    pub(crate) source: ChatContextSource,
    /// What the model reads.
    pub(crate) text: String,
    /// What comes after it and doesn't fit; tools still get the whole text.
    pub(crate) rest: Option<String>,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub(crate) enum ChatContextCapture {
    PermissionRequired,
    Ready(Option<ChatTextContext>),
}

pub(super) fn chat_text_context(text: String, source: ChatContextSource) -> ChatTextContext {
    let (text, rest) = split_chat_text(text);
    ChatTextContext { source, text, rest }
}

fn split_chat_text(mut text: String) -> (String, Option<String>) {
    let Some((end, _)) = text.char_indices().nth(max_chat_context_characters()) else {
        return (text, None);
    };
    let rest = text.split_off(end);
    (text, Some(rest))
}

/// An answer, and how many of the oldest messages had to be left out to make room for it.
#[derive(Debug, Serialize)]
pub(crate) struct ChatReply {
    pub(super) answer: String,
    pub(super) left_out: usize,
}

pub(super) fn chat_request_turns<'a>(
    system: &str,
    messages: &'a [BundledChatMessage],
) -> Result<&'a [BundledChatMessage]> {
    if system.trim().is_empty() {
        bail!("Chat request is empty");
    }
    chat_turns_within_budget(system, messages, PolishRuntime::input_char_budget())
}

/// The active prompt sits in the instructions; what it says of the clipboard goes with the question.
pub(super) fn with_variables_filled(
    system: &str,
    messages: &[BundledChatMessage],
    values: &PromptValues,
) -> (String, Vec<BundledChatMessage>) {
    let system = values.fill(system);
    let mut messages = messages.to_vec();
    let Some(latest) = messages.last_mut() else {
        return (system, messages);
    };
    let system_reading_it = format!("{system} {CLIPBOARD_SYSTEM}");
    let room = PolishRuntime::input_char_budget()
        .saturating_sub(system_reading_it.chars().count() + latest.content.chars().count())
        .min(max_chat_context_characters());
    let Some(copied) = values.clipboard_block(room) else {
        return (system, messages);
    };
    latest.content.insert_str(0, &copied);
    (system_reading_it, messages)
}

/// Keeps the newest turns that fit; llama.cpp would drop the system prompt unannounced.
fn chat_turns_within_budget<'a>(
    system: &str,
    messages: &'a [BundledChatMessage],
    budget: usize,
) -> Result<&'a [BundledChatMessage]> {
    let (latest, earlier) = messages.split_last().context("Chat request is empty")?;
    let mut remaining = budget
        .checked_sub(system.chars().count() + latest.content.chars().count())
        .context(CHAT_TOO_LONG)?;
    let mut first_kept = earlier.len();
    for (index, message) in earlier.iter().enumerate().rev() {
        let Some(left) = remaining.checked_sub(message.content.chars().count()) else {
            break;
        };
        remaining = left;
        first_kept = index;
    }
    Ok(&messages[first_kept..])
}

/// What the chat panel shows, and whether accessibility is the source it can trust to update it.
#[derive(Clone, Debug, PartialEq, Eq)]
pub(crate) struct ShownChatContext {
    pub(crate) capture: ChatContextCapture,
    read_by_accessibility: bool,
}

impl ShownChatContext {
    pub(crate) fn read_by_accessibility(capture: ChatContextCapture) -> Self {
        Self {
            capture,
            read_by_accessibility: true,
        }
    }

    pub(crate) fn read_by_copy(capture: ChatContextCapture) -> Self {
        Self {
            capture,
            read_by_accessibility: false,
        }
    }

    /// An unproven empty read only clears text accessibility produced itself; returns whether the panel changed.
    pub(crate) fn absorb(&mut self, observed: DirectSelection) -> bool {
        let next = match observed {
            DirectSelection::Unavailable => return false,
            DirectSelection::Empty if !self.read_by_accessibility => return false,
            DirectSelection::Empty | DirectSelection::NothingSelected => {
                ChatContextCapture::Ready(None)
            }
            DirectSelection::PermissionRequired => ChatContextCapture::PermissionRequired,
            DirectSelection::Text(text) => ChatContextCapture::Ready(Some(chat_text_context(
                text,
                ChatContextSource::Selection,
            ))),
        };
        self.show(next, true)
    }

    /// A copy that found nothing proves nothing: only found text replaces what the panel shows.
    #[cfg(target_os = "macos")]
    pub(crate) fn absorb_copy(&mut self, copied: Option<ChatTextContext>) -> bool {
        copied.is_some_and(|copied| self.show(ChatContextCapture::Ready(Some(copied)), false))
    }

    fn show(&mut self, next: ChatContextCapture, read_by_accessibility: bool) -> bool {
        self.read_by_accessibility = read_by_accessibility;
        if next == self.capture {
            return false;
        }
        self.capture = next;
        true
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::features::polish::BundledChatRole;

    fn selected(text: &str) -> ChatContextCapture {
        ChatContextCapture::Ready(Some(chat_text_context(
            text.to_owned(),
            ChatContextSource::Selection,
        )))
    }

    fn turn(role: BundledChatRole, content: &str) -> BundledChatMessage {
        BundledChatMessage {
            content: content.to_owned(),
            role,
        }
    }

    #[test]
    fn clips_chat_context_on_character_boundaries() {
        let limit = max_chat_context_characters();

        assert_eq!(
            split_chat_text("short".to_string()),
            ("short".to_string(), None)
        );
        assert_eq!(
            split_chat_text("é".repeat(limit + 1)),
            ("é".repeat(limit), Some("é".to_string()))
        );
    }

    #[test]
    fn a_prompt_run_in_chat_reads_the_clipboard_it_names_as_data() {
        let asked = [
            turn(BundledChatRole::User, "Hi"),
            turn(BundledChatRole::User, "Go"),
        ];

        let (system, messages) = with_variables_filled(
            "Reply to {{clipboard}} from {{app}}.",
            &asked,
            &PromptValues::for_test(Some("Lunch?")),
        );

        assert!(system.starts_with("Reply to the text between <clipboard> tags from Slack."));
        assert!(system.ends_with(CLIPBOARD_SYSTEM));
        assert_eq!(messages[0], asked[0]);
        assert_eq!(messages[1].content, "<clipboard>Lunch?</clipboard>\nGo");
    }

    #[test]
    fn a_long_clipboard_never_makes_the_question_too_long_to_send() {
        let budget = PolishRuntime::input_char_budget();
        let long = "é".repeat(budget * 2);
        let question = turn(BundledChatRole::User, &"q".repeat(budget - 400));

        let (system, messages) = with_variables_filled(
            "Reply to {{clipboard}}.",
            &[question],
            &PromptValues::for_test(Some(&long)),
        );

        assert!(messages[0].content.starts_with("<clipboard>é"));
        assert!(chat_request_turns(&system, &messages).is_ok());
    }

    #[test]
    fn a_selection_as_large_as_the_context_still_leaves_room_to_ask_about_it() {
        let budget = PolishRuntime::input_char_budget();
        let reference = chat_text_context("é".repeat(budget), ChatContextSource::Selection);
        let question = [turn(BundledChatRole::User, "What does this mean?")];

        assert_eq!(
            reference.rest.map(|rest| rest.chars().count()),
            Some(budget - reference.text.chars().count())
        );
        assert_eq!(
            chat_turns_within_budget(&reference.text, &question, budget).unwrap(),
            &question[..]
        );
    }

    #[test]
    fn a_conversation_within_budget_is_sent_whole() {
        let messages = [
            turn(BundledChatRole::User, "first question"),
            turn(BundledChatRole::Assistant, "first answer"),
            turn(BundledChatRole::User, "latest question"),
        ];

        assert_eq!(
            chat_turns_within_budget("system", &messages, 100).unwrap(),
            &messages[..]
        );
    }

    #[test]
    fn a_conversation_over_budget_drops_its_oldest_turns_and_keeps_the_latest() {
        let messages = [
            turn(BundledChatRole::User, "first question"),
            turn(BundledChatRole::Assistant, "first answer"),
            turn(BundledChatRole::User, "second question"),
            turn(BundledChatRole::Assistant, "second answer"),
            turn(BundledChatRole::User, "latest question"),
        ];

        assert_eq!(
            chat_turns_within_budget("system", &messages, 50).unwrap(),
            &messages[2..]
        );
    }

    #[test]
    fn a_latest_turn_that_cannot_fit_is_refused_with_a_way_out() {
        let messages = [
            turn(BundledChatRole::User, "earlier question"),
            turn(BundledChatRole::User, &"é".repeat(40)),
        ];

        let refusal = chat_turns_within_budget("system", &messages, 40).unwrap_err();

        assert_eq!(refusal.to_string(), CHAT_TOO_LONG);
    }

    #[test]
    fn a_request_without_a_question_is_refused() {
        assert!(chat_turns_within_budget("system", &[], 100).is_err());
        assert!(chat_request_turns("  ", &[turn(BundledChatRole::User, "Hi")]).is_err());
    }

    #[test]
    fn an_empty_read_never_clears_text_the_copy_shortcut_found() {
        let mut shown = ShownChatContext::read_by_copy(selected("Slack thread"));

        assert!(!shown.absorb(DirectSelection::Empty));
        assert!(!shown.absorb(DirectSelection::Unavailable));
        assert_eq!(shown.capture, selected("Slack thread"));
    }

    #[test]
    fn accessibility_clears_only_the_text_it_read_itself() {
        let mut shown = ShownChatContext::read_by_copy(selected("Slack thread"));

        assert!(shown.absorb(DirectSelection::Text("hello".to_owned())));
        assert!(shown.absorb(DirectSelection::Empty));
        assert_eq!(shown.capture, ChatContextCapture::Ready(None));
    }

    #[test]
    fn a_terminal_proven_empty_clears_whatever_the_panel_shows() {
        let mut shown = ShownChatContext::read_by_copy(selected("Slack thread"));

        assert!(shown.absorb(DirectSelection::NothingSelected));
        assert_eq!(shown.capture, ChatContextCapture::Ready(None));
    }

    #[cfg(target_os = "macos")]
    #[test]
    fn text_copied_after_a_selection_gesture_stays_until_another_selection_replaces_it() {
        let mut shown = ShownChatContext::read_by_accessibility(selected("Slack thread"));
        let copied =
            || chat_text_context("cargo test output".to_owned(), ChatContextSource::Selection);

        assert!(shown.absorb_copy(Some(copied())));
        assert!(!shown.absorb_copy(None));
        assert!(!shown.absorb(DirectSelection::Empty));
        assert_eq!(shown.capture, selected("cargo test output"));
        assert!(shown.absorb(DirectSelection::Text("Slack reply".to_owned())));
    }

    #[test]
    fn findings_and_the_longest_selection_still_fit_one_request() {
        let budget = PolishRuntime::input_char_budget();
        let selection = "s".repeat(max_chat_context_characters());
        let question = "What do my notes say about this?";

        let room = room_for_findings(question, Some(&selection));

        assert!(room > 500, "{room}");
        let system = "i".repeat(INSTRUCTION_CHARACTERS);
        let asked = format!("{selection}{}{question}", "f".repeat(room));
        let messages = [turn(BundledChatRole::User, &asked)];
        assert!(chat_turns_within_budget(&system, &messages, budget).is_ok());
    }
}
