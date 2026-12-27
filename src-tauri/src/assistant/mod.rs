//! What Echo can do for the user when asked, by voice or in the chat.

mod apps;
mod catalog;
mod notes;
mod numbers;
pub(crate) mod own_tools;
mod places;
mod recall;
mod routing;
mod run;
mod sounds;
mod words;

use anyhow::Result;
use serde::Deserialize;
use std::sync::Arc;
use tauri::AppHandle;

use crate::features::polish::chat_context::room_for_findings;
use crate::features::polish::manager::PolishManager;
use crate::settings::{get_settings, AppSettings};
use catalog::{builtin_lines, BuiltinCall, ToolLine};
pub(crate) use catalog::{Asked, BuiltinPack};
use own_tools::{offered_own_tools, OfferedOwnTool};
pub(crate) use routing::Request;
use routing::{
    decided_calls, grounded_calls, pages, request_body, words_after_name, Call, RequestKind,
};
use run::within_room;
pub(crate) use run::{run, ReadyCall, ToolRun};

struct Offer {
    lines: Vec<ToolLine>,
    own: Vec<OfferedOwnTool>,
}

fn offer(settings: &AppSettings, asked: Asked) -> Offer {
    let own = offered_own_tools(&settings.own_tool_packs);
    let mut lines = builtin_lines(asked, &settings.disabled_tool_packs);
    lines.extend(own.iter().map(|offered| offered.line.clone()));
    Offer { lines, own }
}

type Choice = Option<(RequestKind, Vec<Call>)>;

/// `None` when the chosen model can't pick tools.
async fn choice(
    polish: &PolishManager,
    tools: &[ToolLine],
    request: &Request<'_>,
) -> Result<Option<Choice>> {
    let today = chrono::Local::now().format("%A %Y-%m-%d").to_string();
    let body = request_body(tools, request, &today);
    let Some(answer) = polish.tool_choice(&body).await? else {
        return Ok(None);
    };
    decided_calls(&answer).map(Some)
}

fn chosen_lines(page: &[ToolLine], choice: &Choice) -> Vec<ToolLine> {
    let calls = choice.as_ref().map_or(&[][..], |(_, calls)| calls);
    page.iter()
        .filter(|line| calls.iter().any(|call| call.tool == line.name))
        .cloned()
        .collect()
}

/// Every page elects its tools, then the elected ones compete in one last question.
async fn choice_among_pages(
    polish: &PolishManager,
    pages: Vec<Vec<ToolLine>>,
    request: &Request<'_>,
) -> Result<Option<Choice>> {
    let mut elected = Vec::new();
    let mut last = Choice::None;
    let mut pages_with_a_choice = 0;
    for page in &pages {
        let Some(picked) = choice(polish, page, request).await? else {
            return Ok(None);
        };
        if picked.is_some() {
            pages_with_a_choice += 1;
            elected.extend(chosen_lines(page, &picked));
            last = picked;
        }
    }
    if pages_with_a_choice < 2 {
        return Ok(Some(last));
    }
    choice(polish, &elected, request).await
}

fn ready_call(call: Call, own: &[OfferedOwnTool]) -> Option<ReadyCall> {
    if let Some(offered) = own.iter().find(|offered| offered.line.name == call.tool) {
        let text = call.arguments.get("text").and_then(|text| text.as_str());
        return Some(ReadyCall::Own {
            tool: offered.tool.clone(),
            text: text.unwrap_or_default().to_string(),
        });
    }
    let tool = call.tool.clone();
    let value = serde_json::json!({ "tool": call.tool, "arguments": call.arguments });
    match serde_json::from_value::<BuiltinCall>(value) {
        Ok(call) => Some(ReadyCall::Builtin(call)),
        Err(error) => {
            log::warn!("Skipped '{tool}', called in a way Echo can’t run: {error}");
            None
        }
    }
}

/// The selection stands for the words nobody wrote: "New task" on a selected line is about it.
fn named_call(own: &[OfferedOwnTool], request: &Request<'_>) -> Option<ReadyCall> {
    own.iter().find_map(|OfferedOwnTool { tool, .. }| {
        let words = words_after_name(request.question, &tool.name)?;
        let text = if words.is_empty() {
            request.selection.unwrap_or_default()
        } else {
            words
        };
        Some(ReadyCall::Own {
            tool: tool.clone(),
            text: text.to_string(),
        })
    })
}

/// `None` when the chosen model can't pick tools: the request is then ordinary text.
pub(crate) async fn requested_calls(
    app: &AppHandle,
    polish: &PolishManager,
    asked: Asked,
    request: &Request<'_>,
) -> Result<Option<Vec<ReadyCall>>> {
    let Offer { lines, own } = offer(&get_settings(app), asked);
    if let Some(call) = named_call(&own, request) {
        return Ok(Some(vec![call]));
    }
    let Some(choice) = choice_among_pages(polish, pages(&lines), request).await? else {
        return Ok(None);
    };
    let calls = choice.map_or_else(Vec::new, |(kind, calls)| {
        grounded_calls(kind, calls, request)
    });
    Ok(Some(
        calls
            .into_iter()
            .filter_map(|call| ready_call(call, &own))
            .collect(),
    ))
}

#[derive(Deserialize)]
pub(crate) struct ChatToolRequest {
    question: String,
    earlier: Option<String>,
    selection: Option<String>,
    last_answer: Option<String>,
}

async fn chat_tool_runs(
    app: &AppHandle,
    polish: &PolishManager,
    request: &ChatToolRequest,
) -> Result<Vec<ToolRun>> {
    let room = room_for_findings(&request.question, request.selection.as_deref());
    let request = Request {
        question: &request.question,
        earlier: request.earlier.as_deref(),
        selection: request.selection.as_deref(),
        last_answer: request.last_answer.as_deref(),
    };
    let calls = requested_calls(app, polish, Asked::InChat, &request).await?;
    let mut runs = Vec::new();
    for call in calls.unwrap_or_default() {
        runs.push(run(app, call).await);
    }
    Ok(within_room(runs, room))
}

/// Empty when the message only needs an answer.
#[tauri::command]
pub(crate) async fn run_chat_tools(
    app: AppHandle,
    manager: tauri::State<'_, Arc<PolishManager>>,
    stream_id: String,
    request: ChatToolRequest,
) -> Result<Vec<ToolRun>, String> {
    tokio::select! {
        biased;
        () = manager.await_chat_stop(&stream_id) => Err("Echo chat was stopped".to_string()),
        runs = chat_tool_runs(&app, &manager, &request) => runs.map_err(|error| format!("{error:#}")),
    }
}

#[cfg(test)]
mod tests {
    use super::{named_call, offer, ready_call, Asked, BuiltinCall, Call, ReadyCall, Request};
    use crate::assistant::own_tools::{OwnTool, OwnToolPack, OwnToolStep};
    use crate::settings::{get_default_settings, AppSettings};
    use serde_json::json;

    fn call(tool: &str, arguments: serde_json::Value) -> Call {
        Call {
            tool: tool.to_string(),
            arguments: arguments.as_object().cloned().unwrap_or_default(),
        }
    }

    fn settings_with_an_own_tool() -> AppSettings {
        AppSettings {
            own_tool_packs: vec![OwnToolPack {
                id: "work".to_string(),
                name: "Work".to_string(),
                enabled: true,
                tools: vec![OwnTool {
                    id: "task".to_string(),
                    name: "New task".to_string(),
                    used_when: "the user has something to do".to_string(),
                    steps: vec![OwnToolStep::OpenLink {
                        link: "things:///add?title={text}".to_string(),
                    }],
                }],
            }],
            ..get_default_settings()
        }
    }

    #[test]
    fn a_tool_the_user_made_is_offered_and_runs_like_the_others() {
        let offer = offer(&settings_with_an_own_tool(), Asked::InChat);
        assert!(offer.lines.iter().any(|line| line.name == "own_1_new_task"));

        let ready = ready_call(
            call("own_1_new_task", json!({ "text": "call Ana" })),
            &offer.own,
        );

        assert!(
            matches!(&ready, Some(ReadyCall::Own { tool, text }) if tool.id == "task" && text == "call Ana"),
            "{ready:?}"
        );
    }

    #[test]
    fn a_tool_named_outright_runs_on_the_words_written_or_else_on_the_selection() {
        let own = offer(&settings_with_an_own_tool(), Asked::InChat).own;
        let text_for = |question: &str| {
            let request = Request {
                question,
                earlier: None,
                selection: Some("the selected line"),
                last_answer: None,
            };
            match named_call(&own, &request) {
                Some(ReadyCall::Own { text, .. }) => Some(text),
                _ => None,
            }
        };

        assert_eq!(text_for("New task: call Ana").as_deref(), Some("call Ana"));
        assert_eq!(text_for("New task").as_deref(), Some("the selected line"));
        assert_eq!(text_for("What is a new task?"), None);
    }

    #[test]
    fn a_call_echo_cannot_run_is_skipped_and_the_right_one_still_runs() {
        assert_eq!(
            ready_call(call("create_note", json!({ "title": "Ideas" })), &[]),
            None
        );
        assert_eq!(ready_call(call("delete_everything", json!({})), &[]), None);
        assert_eq!(
            ready_call(call("open_application", json!({ "name": "Slack" })), &[]),
            Some(ReadyCall::Builtin(BuiltinCall::OpenApplication {
                name: "Slack".to_string()
            }))
        );
    }
}
