//! Tools the user makes: a name, when to use it, and apps or links to open in order.

pub(crate) mod commands;

use anyhow::{bail, ensure, Context, Result};
use reqwest::Url;
use serde::{Deserialize, Serialize};
use tauri::AppHandle;

use crate::assistant::catalog::{Argument, ArgumentKind, ToolLine, OWN_TOOL_PREFIX};
use crate::assistant::{apps, words::folded};
use crate::commands::opening::open_link;

/// Where the words of the request go in a link.
const TEXT_PLACE: &str = "{text}";
/// These read files or run code instead of opening something.
const REFUSED_SCHEMES: [&str; 4] = ["data", "file", "javascript", "vbscript"];

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum OwnToolStep {
    OpenApp { name: String },
    OpenLink { link: String },
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct OwnTool {
    pub id: String,
    pub name: String,
    /// Read by the model to know when the tool fits.
    pub used_when: String,
    pub steps: Vec<OwnToolStep>,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct OwnToolPack {
    pub id: String,
    pub name: String,
    pub enabled: bool,
    pub tools: Vec<OwnTool>,
}

/// Every reserved character is escaped, so the words can't end the link's own part early.
fn percent_encoded(text: &str) -> String {
    text.bytes()
        .map(|byte| {
            if byte.is_ascii_alphanumeric() || b"-._~".contains(&byte) {
                char::from(byte).to_string()
            } else {
                format!("%{byte:02X}")
            }
        })
        .collect()
}

fn filled_link(link: &str, text: &str) -> Result<Url> {
    let filled = link.trim().replace(TEXT_PLACE, &percent_encoded(text));
    let url = Url::parse(&filled).with_context(|| format!("“{link}” is not a link"))?;
    ensure!(
        !REFUSED_SCHEMES.contains(&url.scheme()),
        "Echo doesn’t open {} links",
        url.scheme()
    );
    Ok(url)
}

impl OwnToolStep {
    fn validate(&self) -> Result<()> {
        match self {
            Self::OpenApp { name } => {
                ensure!(!name.trim().is_empty(), "Name the app to open.");
            }
            Self::OpenLink { link } => {
                filled_link(link, "text")
                    .context("Write the whole link, such as https://example.com")?;
            }
        }
        Ok(())
    }
}

impl OwnTool {
    fn takes_text(&self) -> bool {
        self.steps
            .iter()
            .any(|step| matches!(step, OwnToolStep::OpenLink { link } if link.contains(TEXT_PLACE)))
    }

    fn validate(&self) -> Result<()> {
        ensure!(!self.name.trim().is_empty(), "Give the tool a name.");
        ensure!(!self.steps.is_empty(), "Add an app or a link to open.");
        self.steps.iter().try_for_each(OwnToolStep::validate)
    }
}

impl OwnToolPack {
    pub fn validate(&self) -> Result<()> {
        ensure!(!self.name.trim().is_empty(), "Give the pack a name.");
        self.tools.iter().try_for_each(OwnTool::validate)
    }
}

/// Numbered, so two tools with one name stay two tools.
fn call_name(index: usize, tool: &OwnTool) -> String {
    let words: Vec<String> = folded(&tool.name)
        .split(|c: char| !c.is_ascii_alphanumeric())
        .filter(|word| !word.is_empty())
        .map(str::to_string)
        .collect();
    format!("{OWN_TOOL_PREFIX}{index}_{}", words.join("_"))
}

fn line(name: String, tool: &OwnTool) -> ToolLine {
    let description = match tool.used_when.trim() {
        "" => tool.name.trim().to_string(),
        used_when => format!("{}. Use it when {used_when}", tool.name.trim()),
    };
    let text = Argument {
        name: "text",
        kind: ArgumentKind::Text,
    };
    ToolLine {
        name,
        description,
        arguments: if tool.takes_text() {
            vec![text]
        } else {
            Vec::new()
        },
    }
}

pub(super) struct OfferedOwnTool {
    pub(super) line: ToolLine,
    pub(super) tool: OwnTool,
}

pub(super) fn offered_own_tools(packs: &[OwnToolPack]) -> Vec<OfferedOwnTool> {
    packs
        .iter()
        .filter(|pack| pack.enabled)
        .flat_map(|pack| &pack.tools)
        .enumerate()
        .map(|(index, tool)| OfferedOwnTool {
            line: line(call_name(index + 1, tool), tool),
            tool: tool.clone(),
        })
        .collect()
}

/// Stops at the first step that fails: the rest may depend on it.
pub(super) async fn run(app: &AppHandle, tool: &OwnTool, text: &str) -> Result<()> {
    if tool.takes_text() && text.trim().is_empty() {
        bail!("say what to put in the link");
    }
    for step in &tool.steps {
        match step {
            OwnToolStep::OpenApp { name } => {
                apps::open(name.clone()).await?;
            }
            OwnToolStep::OpenLink { link } => {
                open_link(app, filled_link(link, text.trim())?.as_str())
                    .with_context(|| format!("“{link}” didn’t open"))?;
            }
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::{filled_link, offered_own_tools, OwnTool, OwnToolPack, OwnToolStep};

    fn link(link: &str) -> OwnToolStep {
        OwnToolStep::OpenLink {
            link: link.to_string(),
        }
    }

    fn tool(name: &str, steps: Vec<OwnToolStep>) -> OwnTool {
        OwnTool {
            id: name.to_string(),
            name: name.to_string(),
            used_when: String::new(),
            steps,
        }
    }

    fn pack(enabled: bool, tools: Vec<OwnTool>) -> OwnToolPack {
        OwnToolPack {
            id: "pack".to_string(),
            name: "Work".to_string(),
            enabled,
            tools,
        }
    }

    #[test]
    fn the_words_of_a_request_cannot_change_the_link_they_go_in() -> anyhow::Result<()> {
        let url = filled_link("https://example.com/new?title={text}&open=1", "a&b=c #é")?;
        assert_eq!(
            url.as_str(),
            "https://example.com/new?title=a%26b%3Dc%20%23%C3%A9&open=1"
        );
        Ok(())
    }

    #[test]
    fn a_link_may_open_another_app_but_never_a_file_or_a_script() {
        assert!(filled_link("things:///add?title={text}", "milk").is_ok());
        for refused in [
            "file:///etc/passwd",
            "javascript:alert(1)",
            "example.com",
            "",
        ] {
            assert!(filled_link(refused, "").is_err(), "{refused}");
        }
    }

    #[test]
    fn two_tools_with_one_name_stay_two_tools() {
        let morning = || tool("Début de journée", vec![link("https://example.com")]);

        let offered = offered_own_tools(&[pack(true, vec![morning(), morning()])]);

        assert_eq!(offered[0].line.name, "own_1_debut_de_journee");
        assert_eq!(offered[1].line.name, "own_2_debut_de_journee");
    }

    #[test]
    fn a_tool_asks_for_words_only_when_its_link_takes_some() {
        let offered = offered_own_tools(&[pack(
            true,
            vec![
                tool("New task", vec![link("things:///add?title={text}")]),
                tool("Dashboard", vec![link("https://example.com")]),
            ],
        )]);

        assert_eq!(offered[0].line.arguments.len(), 1);
        assert!(offered[1].line.arguments.is_empty());
    }

    #[test]
    fn a_pack_turned_off_offers_nothing() {
        let tools = vec![tool("Dashboard", vec![link("https://example.com")])];
        assert!(offered_own_tools(&[pack(false, tools)]).is_empty());
    }

    #[test]
    fn a_tool_that_could_not_run_is_never_saved() {
        let app = OwnToolStep::OpenApp {
            name: " ".to_string(),
        };
        for broken in [
            tool("", vec![link("https://example.com")]),
            tool("Empty", Vec::new()),
            tool("App", vec![app]),
            tool("Link", vec![link("not a link")]),
        ] {
            assert!(
                pack(true, vec![broken.clone()]).validate().is_err(),
                "{broken:?}"
            );
        }
        assert!(pack(true, Vec::new()).validate().is_ok());
    }
}
