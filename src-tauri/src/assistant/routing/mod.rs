//! One short question to the local model: which tools, if any, does this request need?
//!
//! The chat itself never carries the tools: thirty schemas alone fill half of its context.

mod grounding;
mod long_request;
mod naming;
mod prompt;

use anyhow::{Context, Result};
use serde::Deserialize;
use serde_json::{json, Map, Value};

use super::catalog::ToolLine;
pub(super) use grounding::grounded_calls;
use long_request::shortened;
pub(super) use naming::words_after_name;
use prompt::{decision_format, system_prompt};

const MOST_CALLS: usize = 3;
const ANSWER_TOKENS: usize = 700;
/// Leaves room in the model's 4096 tokens for the instructions, the request and the answer.
const PAGE_CHARACTERS: usize = 4_000;

#[derive(Clone, Copy, Debug)]
pub(crate) struct Request<'a> {
    pub(crate) question: &'a str,
    /// What the user asked just before: "and bread too" means nothing alone.
    pub(crate) earlier: Option<&'a str>,
    pub(crate) selection: Option<&'a str>,
    pub(crate) last_answer: Option<&'a str>,
}

#[derive(Clone, Copy, Debug, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub(super) enum RequestKind {
    Order,
    Lookup,
}

#[derive(Clone, Debug, Deserialize, PartialEq)]
pub(super) struct Call {
    pub(super) tool: String,
    pub(super) arguments: Map<String, Value>,
}

#[derive(Debug, Deserialize, PartialEq)]
#[serde(tag = "request", rename_all = "snake_case")]
enum Decision {
    Talk,
    Order { calls: Vec<Call> },
    Lookup { calls: Vec<Call> },
}

#[derive(Deserialize)]
struct Completion {
    choices: Vec<Choice>,
}

#[derive(Deserialize)]
struct Choice {
    message: Message,
}

#[derive(Deserialize)]
struct Message {
    content: String,
}

fn question_for_the_model(request: &Request<'_>) -> String {
    let mut text = shortened(request.question);
    if let Some(earlier) = request.earlier {
        text = format!(
            "Earlier request: {}\nLatest request: {text}",
            shortened(earlier)
        );
    }
    if request.selection.is_some() {
        text.push_str(" [text selected]");
    }
    if request.last_answer.is_some() {
        text.push_str(" [Echo answered]");
    }
    text
}

pub(super) fn request_body(tools: &[ToolLine], request: &Request<'_>, today: &str) -> Value {
    json!({
        "model": "polish",
        "temperature": 0,
        "max_tokens": ANSWER_TOKENS,
        "messages": [
            { "role": "system", "content": system_prompt(tools, today) },
            { "role": "user", "content": question_for_the_model(request) },
        ],
        "response_format": decision_format(tools),
    })
}

/// The same call twice would run twice, and cycling the sounds twice lands elsewhere.
fn without_repeats(calls: Vec<Call>) -> Vec<Call> {
    let mut kept: Vec<Call> = Vec::new();
    for call in calls {
        if !kept.contains(&call) {
            kept.push(call);
        }
    }
    kept
}

pub(super) fn decided_calls(completion: &str) -> Result<Option<(RequestKind, Vec<Call>)>> {
    let completion: Completion =
        serde_json::from_str(completion).context("the local model’s choice is not a completion")?;
    let choice = completion
        .choices
        .first()
        .context("the local model made no choice")?;
    let decision: Decision = serde_json::from_str(&choice.message.content)
        .context("the local model’s choice can’t be read")?;
    Ok(match decision {
        Decision::Talk => None,
        Decision::Order { calls } => Some((RequestKind::Order, without_repeats(calls))),
        Decision::Lookup { calls } => Some((RequestKind::Lookup, without_repeats(calls))),
    })
}

/// However many tools the user adds, the model reads one page of them at a time.
pub(super) fn pages(tools: &[ToolLine]) -> Vec<Vec<ToolLine>> {
    let mut pages: Vec<Vec<ToolLine>> = Vec::new();
    let mut used = PAGE_CHARACTERS;
    for tool in tools {
        let length = prompt::line(tool).chars().count();
        if used + length > PAGE_CHARACTERS {
            pages.push(Vec::new());
            used = 0;
        }
        used += length;
        if let Some(page) = pages.last_mut() {
            page.push(tool.clone());
        }
    }
    pages
}

#[cfg(test)]
mod tests {
    use super::{decided_calls, pages, request_body, Request, RequestKind};
    use crate::assistant::catalog::{builtin_lines, Asked, ToolLine};
    use serde_json::{json, Value};

    fn completion(content: &Value) -> String {
        json!({ "choices": [{ "message": { "content": content.to_string() } }] }).to_string()
    }

    fn asking(question: &str) -> Request<'_> {
        Request {
            question,
            earlier: None,
            selection: None,
            last_answer: None,
        }
    }

    fn sent_question(request: &Request<'_>) -> String {
        request_body(&[], request, "2026-12-25")["messages"][1]["content"]
            .as_str()
            .unwrap_or_default()
            .to_string()
    }

    #[test]
    fn ordinary_talk_calls_nothing() -> anyhow::Result<()> {
        assert_eq!(
            decided_calls(&completion(&json!({ "request": "talk" })))?,
            None
        );
        Ok(())
    }

    #[test]
    fn an_order_keeps_its_calls_in_order_and_drops_repeats() -> anyhow::Result<()> {
        let open =
            |name: &str| json!({ "tool": "open_application", "arguments": { "name": name } });
        let answer =
            json!({ "request": "order", "calls": [open("Slack"), open("Notes"), open("Slack")] });

        let (kind, calls) =
            decided_calls(&completion(&answer))?.unwrap_or((RequestKind::Lookup, vec![]));

        let names: Vec<&Value> = calls.iter().map(|call| &call.arguments["name"]).collect();
        assert_eq!(kind, RequestKind::Order);
        assert_eq!(names, ["Slack", "Notes"]);
        Ok(())
    }

    #[test]
    fn an_answer_that_is_not_a_choice_is_an_error() {
        assert!(decided_calls("<html>502 Bad Gateway</html>").is_err());
        assert!(decided_calls(&completion(&json!("Sure, opening Slack"))).is_err());
    }

    #[test]
    fn the_model_hears_what_the_request_points_at_but_never_reads_it() {
        let request = Request {
            earlier: Some("Add milk to my Groceries note"),
            selection: Some("a private paragraph"),
            ..asking("And this too")
        };

        let sent = sent_question(&request);

        assert!(sent.contains("Groceries") && sent.contains("[text selected]"));
        assert!(!sent.contains("a private paragraph"));
    }

    #[test]
    fn a_long_paste_keeps_the_request_at_either_end() {
        let paste = "é".repeat(5000);
        let sent = sent_question(&asking(&format!("Save this {paste} in my notes")));

        assert!(sent.starts_with("Save this") && sent.ends_with("in my notes"));
        assert!(sent.chars().count() < 1000);
    }

    #[test]
    fn the_builtin_tools_fit_one_page_and_hundreds_still_reach_the_model() {
        let builtins = builtin_lines(Asked::InChat, &[]);
        assert_eq!(pages(&builtins).len(), 1);

        let many: Vec<ToolLine> = (0..300)
            .map(|index| ToolLine {
                name: format!("own_tool_{index}"),
                ..builtins[0].clone()
            })
            .collect();
        let pages = pages(&many);
        assert!(pages.len() > 1);
        assert_eq!(pages.concat(), many);
    }

    #[test]
    fn the_model_names_the_tool_before_it_writes_the_arguments() {
        let body = request_body(
            &builtin_lines(Asked::InChat, &[]),
            &asking("Open Slack"),
            "2026-12-25",
        )
        .to_string();

        let place = |text: &str| body.find(text).unwrap_or(usize::MAX);
        assert!(place(r#""request":{"enum""#) < place(r#""calls":{"#));
        assert!(place(r#""tool":{"const""#) < place(r#""arguments":{"#));
    }

    #[test]
    fn without_any_tool_there_is_nothing_to_ask() {
        assert!(pages(&[]).is_empty());
    }
}
