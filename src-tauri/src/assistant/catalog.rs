//! Every tool the local model can pick: its wording for the model, and the typed call it becomes.

use serde::{Deserialize, Serialize};

/// Starts the name of every tool the user made, so none can stand in for a built-in one.
pub(super) const OWN_TOOL_PREFIX: &str = "own_";

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum BuiltinPack {
    Computer,
    Notes,
    YourWords,
    Numbers,
    Web,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(super) enum ArgumentKind {
    Text,
    Number,
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub(super) struct Argument {
    pub(super) name: &'static str,
    pub(super) kind: ArgumentKind,
}

/// One line of the model's tool list.
#[derive(Clone, Debug, PartialEq, Eq)]
pub(super) struct ToolLine {
    pub(super) name: String,
    pub(super) description: String,
    pub(super) arguments: Vec<Argument>,
}

#[derive(Clone, Debug, PartialEq, Deserialize)]
#[serde(tag = "tool", content = "arguments", rename_all = "snake_case")]
pub(crate) enum BuiltinCall {
    OpenApplication {
        name: String,
    },
    OpenFolder {
        folder: String,
    },
    CycleFeedbackSounds {},
    CreateNote {
        title: String,
        content: String,
    },
    AppendToNote {
        title: String,
        content: String,
    },
    SearchNotes {
        query: String,
    },
    SearchDictations {
        query: String,
    },
    SearchMeetings {
        query: String,
    },
    Calculate {
        expression: String,
    },
    CurrentTime {},
    DaysBetween {
        from: String,
        to: String,
    },
    ConvertUnits {
        quantity: f64,
        from: String,
        to: String,
    },
    SearchWeb {
        query: String,
    },
    OpenWebsite {
        url: String,
    },
}

struct Builtin {
    name: &'static str,
    pack: BuiltinPack,
    description: &'static str,
    texts: &'static [&'static str],
    /// The island has no room to read out what was found, so speech is not offered these.
    needs_an_answer: bool,
}

const fn builtin(
    name: &'static str,
    pack: BuiltinPack,
    description: &'static str,
    texts: &'static [&'static str],
) -> Builtin {
    Builtin {
        name,
        pack,
        description,
        texts,
        needs_an_answer: false,
    }
}

const fn reading(name: &'static str, pack: BuiltinPack, description: &'static str) -> Builtin {
    Builtin {
        name,
        pack,
        description,
        texts: &["query"],
        needs_an_answer: true,
    }
}

const QUANTITY: &str = "quantity";

/// The wording is measured: each change can move which tool a 4B model picks.
const BUILTINS: &[Builtin] = &[
    builtin(
        "open_application",
        BuiltinPack::Computer,
        "Open an app installed on this computer.",
        &["name"],
    ),
    builtin(
        "open_folder",
        BuiltinPack::Computer,
        "Open a folder such as Downloads or Documents.",
        &["folder"],
    ),
    builtin(
        "create_note",
        BuiltinPack::Notes,
        "Write a new note.",
        &["title", "content"],
    ),
    builtin(
        "append_to_note",
        BuiltinPack::Notes,
        "Add text to a note that already exists.",
        &["title", "content"],
    ),
    reading(
        "search_notes",
        BuiltinPack::Notes,
        "Find or list what the user wrote in their notes. Leave query empty to list them all.",
    ),
    reading(
        "search_dictations",
        BuiltinPack::YourWords,
        "Find what the user dictated to Echo before.",
    ),
    reading(
        "search_meetings",
        BuiltinPack::YourWords,
        "Find what was said in the user's recorded meetings, or summarize one.",
    ),
    builtin(
        "calculate",
        BuiltinPack::Numbers,
        "Compute an arithmetic expression exactly.",
        &["expression"],
    ),
    builtin(
        "current_time",
        BuiltinPack::Numbers,
        "Tell today's date and the time.",
        &[],
    ),
    builtin(
        "days_between",
        BuiltinPack::Numbers,
        "Count the days between two dates, written YYYY-MM-DD.",
        &["from", "to"],
    ),
    builtin(
        "convert_units",
        BuiltinPack::Numbers,
        "Convert a quantity from one unit to another.",
        &[QUANTITY, "from", "to"],
    ),
    builtin(
        "search_web",
        BuiltinPack::Web,
        "Search the web in the browser.",
        &["query"],
    ),
    builtin(
        "open_website",
        BuiltinPack::Web,
        "Open a website in the browser.",
        &["url"],
    ),
    builtin(
        "cycle_feedback_sounds",
        BuiltinPack::Computer,
        "Switch Echo's recording sounds to the next sound theme.",
        &[],
    ),
];

impl Builtin {
    fn line(&self) -> ToolLine {
        let arguments = self
            .texts
            .iter()
            .map(|name| Argument {
                name,
                kind: if *name == QUANTITY {
                    ArgumentKind::Number
                } else {
                    ArgumentKind::Text
                },
            })
            .collect();
        ToolLine {
            name: self.name.to_string(),
            description: self.description.to_string(),
            arguments,
        }
    }
}

/// Where the request comes from decides what can be shown back.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum Asked {
    InChat,
    ByVoice,
}

pub(super) fn builtin_lines(asked: Asked, turned_off: &[BuiltinPack]) -> Vec<ToolLine> {
    BUILTINS
        .iter()
        .filter(|tool| !turned_off.contains(&tool.pack))
        .filter(|tool| asked == Asked::InChat || !tool.needs_an_answer)
        .map(Builtin::line)
        .collect()
}

#[cfg(test)]
mod tests {
    use super::{builtin_lines, ArgumentKind, Asked, BuiltinCall, BuiltinPack, ToolLine};
    use serde_json::{json, Map, Value};

    fn names(lines: &[ToolLine]) -> Vec<&str> {
        lines.iter().map(|line| line.name.as_str()).collect()
    }

    #[test]
    fn every_tool_offered_to_the_model_is_one_echo_can_run() -> anyhow::Result<()> {
        let lines = builtin_lines(Asked::InChat, &[]);
        assert_eq!(lines.len(), 14);
        for line in lines {
            let arguments: Map<String, Value> = line
                .arguments
                .iter()
                .map(|argument| {
                    let value = match argument.kind {
                        ArgumentKind::Text => json!("x"),
                        ArgumentKind::Number => json!(1.5),
                    };
                    (argument.name.to_string(), value)
                })
                .collect();
            let call = json!({ "tool": line.name, "arguments": arguments });
            serde_json::from_value::<BuiltinCall>(call)?;
        }
        Ok(())
    }

    #[test]
    fn a_pack_turned_off_is_never_offered() {
        let lines = builtin_lines(Asked::InChat, &[BuiltinPack::Web, BuiltinPack::Notes]);
        let names = names(&lines);
        assert!(!names.contains(&"search_web") && !names.contains(&"create_note"));
        assert!(names.contains(&"open_application"));
    }

    #[test]
    fn speech_is_only_offered_what_the_island_can_show_whole() {
        let lines = builtin_lines(Asked::ByVoice, &[]);
        let names = names(&lines);
        assert!(!names.contains(&"search_meetings"));
        assert!(names.contains(&"create_note") && names.contains(&"calculate"));
    }
}
