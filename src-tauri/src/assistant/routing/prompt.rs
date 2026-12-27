use serde_json::{json, Map, Value};

use super::MOST_CALLS;
use crate::assistant::catalog::{ArgumentKind, ToolLine};

/// Measured on Qwen3 4B in English and French. "When in doubt, talk" and the marker examples
/// each fix requests the model otherwise gets wrong, so reword only against that measure.
const INSTRUCTIONS: &str = r#"First say what the request is:
- "order": the user tells the computer to do one of these actions now
- "lookup": the user asks about their own notes, dictations or meetings, or for exact arithmetic, a date, the time or a unit conversion
- "talk": everything else. Questions about the world or how to do something, writing or rewriting a text, translating, explaining, summarizing given text, examples, opinions, follow-up questions, and remarks about what someone did, needs or should do. When in doubt, talk.

Reply with JSON. For talk: {"request": "talk"}. Otherwise add "calls", one per action, in order, at most 3.
Adding to a note finds the note by itself: never search first. search_web only when the user asks to search the web.
Copy names and text from the request in the user's own language.

The user may point at text instead of repeating it. Write the marker as the argument:
- {{selection}} is the text selected in their app: "this", "this text", "ce passage"
- {{answer}} is your last answer: "that", "your answer", "ta réponse"

Examples:
"Start Spotify" -> {"request": "order", "calls": [{"tool": "open_application", "arguments": {"name": "Spotify"}}]}
"How do I close a tab in Spotify?" -> {"request": "talk"}
"Keep this in my notes" [text selected] -> {"request": "order", "calls": [{"tool": "create_note", "arguments": {"title": "", "content": "{{selection}}"}}]}
"Put your answer in my Work note" [Echo answered] -> {"request": "order", "calls": [{"tool": "append_to_note", "arguments": {"title": "Work", "content": "{{answer}}"}}]}
"Rewrite this politely" [text selected] -> {"request": "talk"}
"I should buy a new notebook" -> {"request": "talk"}"#;

pub(super) fn line(tool: &ToolLine) -> String {
    let arguments: Vec<&str> = tool
        .arguments
        .iter()
        .map(|argument| argument.name)
        .collect();
    format!(
        "- {}({}): {}",
        tool.name,
        arguments.join(", "),
        tool.description
    )
}

pub(super) fn system_prompt(tools: &[ToolLine], today: &str) -> String {
    let lines: Vec<String> = tools.iter().map(line).collect();
    format!(
        "You read the latest request of a computer user and decide whether it needs their computer's tools.\n\nTools:\n{}\n\n{INSTRUCTIONS}\n\nToday is {today}.",
        lines.join("\n")
    )
}

fn object(properties: Map<String, Value>) -> Value {
    let required: Vec<&String> = properties.keys().collect();
    json!({
        "type": "object",
        "required": required,
        "additionalProperties": false,
        "properties": properties,
    })
}

fn call_format(tool: &ToolLine) -> Value {
    let arguments: Map<String, Value> = tool
        .arguments
        .iter()
        .map(|argument| {
            let kind = match argument.kind {
                ArgumentKind::Text => "string",
                ArgumentKind::Number => "number",
            };
            (argument.name.to_string(), json!({ "type": kind }))
        })
        .collect();
    // the server writes keys in this order, and the arguments only make sense after the tool
    let mut call = Map::new();
    call.insert("tool".to_string(), json!({ "const": tool.name }));
    call.insert("arguments".to_string(), object(arguments));
    json!({
        "type": "object",
        "required": ["tool", "arguments"],
        "additionalProperties": false,
        "properties": call,
    })
}

/// The server can only answer in this shape, so a tool the user turned off can’t be called.
pub(super) fn decision_format(tools: &[ToolLine]) -> Value {
    let calls: Vec<Value> = tools.iter().map(call_format).collect();
    json!({
        "type": "json_schema",
        "json_schema": {
            "name": "decision",
            "strict": true,
            "schema": {
                "anyOf": [
                    {
                        "type": "object",
                        "required": ["request"],
                        "additionalProperties": false,
                        "properties": { "request": { "const": "talk" } },
                    },
                    {
                        "type": "object",
                        "required": ["request", "calls"],
                        "additionalProperties": false,
                        "properties": {
                            "request": { "enum": ["order", "lookup"] },
                            "calls": {
                                "type": "array",
                                "minItems": 1,
                                "maxItems": MOST_CALLS,
                                "items": { "anyOf": calls },
                            },
                        },
                    },
                ],
            },
        },
    })
}
