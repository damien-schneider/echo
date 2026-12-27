//! Runs one call and says what really happened.

use anyhow::{Context, Result};
use serde::Serialize;
use std::sync::Arc;
use tauri::{AppHandle, Manager};

use super::catalog::BuiltinCall;
use super::notes::{Added, Notes};
use super::own_tools::{self, OwnTool};
use super::recall::{passages, Passage, Said};
use super::{apps, numbers, places, sounds};
use crate::managers::history::HistoryManager;
use crate::managers::meeting::MeetingManager;

const NOTES_READ: usize = 4;

/// A call checked against the tools that exist, ready to run.
#[derive(Clone, Debug, PartialEq)]
pub(crate) enum ReadyCall {
    Builtin(BuiltinCall),
    Own { tool: OwnTool, text: String },
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub(crate) struct ToolRun {
    pub(crate) succeeded: bool,
    /// What the user reads: the app that opened, the note that was written, the reason it failed.
    pub(crate) message: String,
    /// What the model reads to answer. `None` when the run is the whole answer.
    pub(crate) findings: Option<String>,
}

impl ToolRun {
    fn done(message: impl Into<String>) -> Self {
        Self {
            succeeded: true,
            message: message.into(),
            findings: None,
        }
    }

    fn found(message: impl Into<String>, findings: impl Into<String>) -> Self {
        Self {
            findings: Some(findings.into()),
            ..Self::done(message)
        }
    }

    /// An exact result is shown as it is, and given to the model to phrase.
    fn exact(result: String) -> Self {
        Self::found(result.clone(), result)
    }

    fn passages(place: &str, query: &str, found: &[Passage]) -> Self {
        if found.is_empty() {
            let message = format!("Found nothing in your {place}");
            let findings = format!("Nothing in the user's {place} matches: {query}");
            return Self::found(message, findings);
        }
        let sources: Vec<&str> = found
            .iter()
            .map(|passage| passage.source.as_str())
            .collect();
        let texts: Vec<String> = found
            .iter()
            .map(|passage| format!("[{}]\n{}", passage.source, passage.text))
            .collect();
        Self::found(
            format!("Read in your {place}: {}", sources.join("; ")),
            format!("From the user's {place}:\n\n{}", texts.join("\n\n")),
        )
    }
}

fn clipped(findings: String, length: usize) -> String {
    match findings.char_indices().nth(length) {
        Some((end, _)) => format!("{}…", findings[..end].trim_end()),
        None => findings,
    }
}

/// Every tool that read something keeps an equal share of the room.
pub(super) fn within_room(runs: Vec<ToolRun>, room: usize) -> Vec<ToolRun> {
    let readers = runs.iter().filter(|run| run.findings.is_some()).count();
    let share = room / readers.max(1);
    runs.into_iter()
        .map(|run| ToolRun {
            findings: run.findings.map(|findings| clipped(findings, share)),
            ..run
        })
        .collect()
}

/// What each call was trying to do, in the words that follow "Couldn’t".
fn attempted(call: &ReadyCall) -> String {
    let call = match call {
        ReadyCall::Own { tool, .. } => return format!("run {}", tool.name),
        ReadyCall::Builtin(call) => call,
    };
    match call {
        BuiltinCall::OpenApplication { name } => format!("open {name}"),
        BuiltinCall::OpenFolder { folder } => format!("open {folder}"),
        BuiltinCall::CycleFeedbackSounds {} => "switch the sound theme".to_string(),
        BuiltinCall::CreateNote { .. } => "save the note".to_string(),
        BuiltinCall::AppendToNote { title, .. } => format!("add to “{title}”"),
        BuiltinCall::SearchNotes { .. } => "read your notes".to_string(),
        BuiltinCall::SearchDictations { .. } => "read your dictations".to_string(),
        BuiltinCall::SearchMeetings { .. } => "read your meetings".to_string(),
        BuiltinCall::Calculate { expression } => format!("compute {expression}"),
        BuiltinCall::CurrentTime {} => "read the time".to_string(),
        BuiltinCall::DaysBetween { from, to } => format!("count the days from {from} to {to}"),
        BuiltinCall::ConvertUnits { from, to, .. } => format!("convert {from} to {to}"),
        BuiltinCall::SearchWeb { .. } => "search the web".to_string(),
        BuiltinCall::OpenWebsite { url } => format!("open {url}"),
    }
}

fn notes(app: &AppHandle) -> Result<Notes> {
    let folder = app
        .path()
        .app_data_dir()
        .context("this computer has no app data folder")?
        .join("notes");
    Ok(Notes::in_folder(folder))
}

fn read_notes(app: &AppHandle, query: &str) -> Result<ToolRun> {
    let found: Vec<Passage> = notes(app)?
        .search(query, NOTES_READ)?
        .into_iter()
        .map(|note| Passage {
            source: note.title,
            text: note.excerpt,
        })
        .collect();
    Ok(ToolRun::passages("notes", query, &found))
}

async fn dictations(app: &AppHandle) -> Result<Vec<Said>> {
    let history = app.state::<Arc<HistoryManager>>().inner().clone();
    let entries = history.get_history_entries().await?;
    Ok(entries
        .into_iter()
        .map(|entry| Said {
            title: None,
            at: entry.timestamp,
            text: entry
                .post_processed_text
                .unwrap_or(entry.transcription_text),
        })
        .collect())
}

/// The summary leads: when a meeting is long, it is the part that says the most.
fn meetings(app: &AppHandle) -> Result<Vec<Said>> {
    let manager = app.state::<Arc<MeetingManager>>().inner().clone();
    manager
        .list_meetings()?
        .into_iter()
        .map(|meeting| {
            let summary = manager.get_meeting(meeting.id)?.summary;
            let lines = manager
                .get_meeting_segments(meeting.id)?
                .into_iter()
                .map(|segment| format!("{}: {}", segment.speaker_label, segment.text));
            Ok(Said {
                title: Some(meeting.title),
                at: meeting.start_time,
                text: summary
                    .into_iter()
                    .chain(lines)
                    .collect::<Vec<_>>()
                    .join("\n"),
            })
        })
        .collect()
}

async fn read_meetings(app: &AppHandle, query: String) -> Result<ToolRun> {
    let app = app.clone();
    tauri::async_runtime::spawn_blocking(move || {
        let spoken: Vec<Said> = meetings(&app)?
            .into_iter()
            .filter(|meeting| !meeting.text.is_empty())
            .collect();
        Ok(ToolRun::passages(
            "meetings",
            &query,
            &passages(&query, spoken),
        ))
    })
    .await
    .context("the search stopped")?
}

fn added_message(added: Added) -> String {
    match added {
        Added::ToNote(title) => format!("Added to the note “{title}”"),
        Added::ToNewNote(title) => format!("Created the note “{title}”"),
    }
}

async fn run_builtin(app: &AppHandle, call: BuiltinCall) -> Result<ToolRun> {
    Ok(match call {
        BuiltinCall::OpenApplication { name } => {
            ToolRun::done(format!("Opened {}", apps::open(name).await?))
        }
        BuiltinCall::OpenFolder { folder } => {
            places::open_folder(app, &folder)?;
            ToolRun::done(format!("Opened {folder}"))
        }
        BuiltinCall::CycleFeedbackSounds {} => ToolRun::done(format!(
            "Sound theme changed to {}",
            sounds::cycle_feedback_sounds(app)?
        )),
        BuiltinCall::CreateNote { title, content } => {
            let title = notes(app)?.create(&title, &content)?;
            ToolRun::done(format!("Saved the note “{title}”"))
        }
        BuiltinCall::AppendToNote { title, content } => {
            ToolRun::done(added_message(notes(app)?.add_to(&title, &content)?))
        }
        BuiltinCall::SearchNotes { query } => read_notes(app, &query)?,
        BuiltinCall::SearchDictations { query } => {
            let found = passages(&query, dictations(app).await?);
            ToolRun::passages("dictations", &query, &found)
        }
        BuiltinCall::SearchMeetings { query } => read_meetings(app, query).await?,
        BuiltinCall::Calculate { expression } => ToolRun::exact(numbers::calculation(&expression)?),
        BuiltinCall::CurrentTime {} => ToolRun::exact(numbers::current_time()),
        BuiltinCall::DaysBetween { from, to } => ToolRun::exact(numbers::days_between(&from, &to)?),
        BuiltinCall::ConvertUnits { quantity, from, to } => {
            ToolRun::exact(numbers::conversion(quantity, &from, &to)?)
        }
        BuiltinCall::SearchWeb { query } => {
            places::search_web(app, &query)?;
            ToolRun::done(format!("Opened a web search for “{query}”"))
        }
        BuiltinCall::OpenWebsite { url } => {
            ToolRun::done(format!("Opened {}", places::open_website(app, &url)?))
        }
    })
}

pub(crate) async fn run(app: &AppHandle, call: ReadyCall) -> ToolRun {
    let attempt = attempted(&call);
    let outcome = match call {
        ReadyCall::Builtin(call) => run_builtin(app, call).await,
        ReadyCall::Own { tool, text } => own_tools::run(app, &tool, &text)
            .await
            .map(|()| ToolRun::done(format!("Ran {}", tool.name))),
    };
    outcome.unwrap_or_else(|error| {
        log::warn!("A tool failed: {error:#}");
        ToolRun {
            succeeded: false,
            message: format!("Couldn’t {attempt}: {error:#}"),
            findings: None,
        }
    })
}

#[cfg(test)]
mod tests {
    use super::{within_room, Passage, ToolRun};

    #[test]
    fn what_was_read_names_its_sources_to_the_user_and_to_the_model() {
        let found = [Passage {
            source: "Weekly sync, 12 December 2026".to_string(),
            text: "Ship on Friday".to_string(),
        }];

        let run = ToolRun::passages("meetings", "ship", &found);

        assert_eq!(
            run.message,
            "Read in your meetings: Weekly sync, 12 December 2026"
        );
        let findings = run.findings.unwrap_or_default();
        assert!(findings.contains("[Weekly sync, 12 December 2026]\nShip on Friday"));
    }

    #[test]
    fn everything_read_shares_the_room_the_model_has_left() {
        let runs = vec![
            ToolRun::found("Read in your notes", "é".repeat(300)),
            ToolRun::done("Opened Slack"),
            ToolRun::found("16", "16"),
        ];

        let runs = within_room(runs, 200);

        let lengths: Vec<usize> = runs
            .iter()
            .flat_map(|run| &run.findings)
            .map(|findings| findings.chars().count())
            .collect();
        assert_eq!(lengths, [101, 2]);
        assert_eq!(runs[1], ToolRun::done("Opened Slack"));
    }

    #[test]
    fn finding_nothing_is_told_to_the_model_so_it_cannot_make_something_up() {
        let run = ToolRun::passages("notes", "visa", &[]);

        assert_eq!(run.message, "Found nothing in your notes");
        assert!(run
            .findings
            .is_some_and(|findings| findings.contains("visa")));
    }
}
