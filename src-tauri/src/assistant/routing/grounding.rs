//! What a small model gets wrong in ways code can settle without judging the request.

use serde_json::{Map, Value};

use super::long_request::with_words_left_out;
use super::{Call, Request, RequestKind};
use crate::assistant::catalog::OWN_TOOL_PREFIX;
use crate::assistant::words::folded;

const SELECTION_MARKER: &str = "{{selection}}";
const ANSWER_MARKER: &str = "{{answer}}";

/// Words the model sometimes copies as if they were the text they point at.
const POINTING_WORDS: &[&str] = &[
    "this",
    "that",
    "it",
    "this text",
    "that text",
    "the text",
    "the selection",
    "your answer",
    "the answer",
    "ca",
    "cela",
    "ceci",
    "ce texte",
    "ce passage",
    "le texte",
    "la selection",
    "ta reponse",
    "la reponse",
];

fn pointed_text<'a>(request: &Request<'a>) -> Option<&'a str> {
    request.selection.or(request.last_answer)
}

/// `None` when the argument points at a text that isn't there.
fn resolved_text(text: &str, request: &Request<'_>) -> Option<String> {
    let bare = folded(text.trim());
    if POINTING_WORDS.contains(&bare.as_str()) {
        return pointed_text(request).map(str::to_string);
    }
    let mut resolved = with_words_left_out(text.to_string(), request.question);
    for (marker, target) in [
        (SELECTION_MARKER, request.selection),
        (ANSWER_MARKER, request.last_answer),
    ] {
        if resolved.contains(marker) {
            resolved = resolved.replace(marker, target.or(pointed_text(request))?);
        }
    }
    Some(resolved)
}

fn with_resolved_text(call: Call, request: &Request<'_>) -> Option<Call> {
    let arguments = call
        .arguments
        .into_iter()
        .map(|(name, value)| {
            let value = match value {
                Value::String(text) => Value::String(resolved_text(&text, request)?),
                other => other,
            };
            Some((name, value))
        })
        .collect::<Option<Map<_, _>>>()?;
    Some(Call { arguments, ..call })
}

fn text_argument<'a>(call: &'a Call, name: &str) -> &'a str {
    call.arguments
        .get(name)
        .and_then(Value::as_str)
        .unwrap_or_default()
        .trim()
}

/// "calculatrice" was said for Calculator: four shared letters are enough, none are not.
fn says_name(question: &str, name: &str) -> bool {
    let question = folded(question);
    let said: Vec<&str> = question.split(|c: char| !c.is_alphanumeric()).collect();
    folded(name)
        .split(|c: char| !c.is_alphanumeric())
        .filter(|word| !word.is_empty())
        .any(|word| {
            let start: String = word.chars().take(4).collect();
            said.contains(&word)
                || (start.chars().count() == 4 && said.iter().any(|w| w.starts_with(&start)))
        })
}

/// Every address has these, so saying one names no site.
const ADDRESS_WORDS: &[&str] = &["com", "http", "https", "www"];

fn names_site(question: &str, url: &str) -> bool {
    folded(url)
        .split(|c: char| !c.is_alphanumeric())
        .filter(|word| !ADDRESS_WORDS.contains(word))
        .any(|word| says_name(question, word))
}

const WEB_WORDS: &[&str] = &["duckduckgo", "google", "internet", "ligne", "online", "web"];

fn names_the_web(question: &str) -> bool {
    folded(question)
        .split(|c: char| !c.is_alphanumeric())
        .any(|word| WEB_WORDS.contains(&word))
}

/// A remark echoed back as a note, or an app nobody named, was never an order.
fn was_asked_for(call: &Call, kind: RequestKind, request: &Request<'_>) -> bool {
    match call.tool.as_str() {
        "create_note" | "append_to_note" => {
            let content = folded(text_argument(call, "content"));
            !content.is_empty() && content != folded(request.question.trim())
        }
        "open_application" => says_name(request.question, text_argument(call, "name")),
        // these can send words off this computer
        "search_web" => kind == RequestKind::Order || names_the_web(request.question),
        "open_website" => names_site(request.question, text_argument(call, "url")),
        tool => !tool.starts_with(OWN_TOOL_PREFIX) || kind == RequestKind::Order,
    }
}

pub(in crate::assistant) fn grounded_calls(
    kind: RequestKind,
    calls: Vec<Call>,
    request: &Request<'_>,
) -> Vec<Call> {
    calls
        .into_iter()
        .filter_map(|call| with_resolved_text(call, request))
        .filter(|call| was_asked_for(call, kind, request))
        .collect()
}

#[cfg(test)]
mod tests {
    use super::{grounded_calls, Call, Request, RequestKind};
    use serde_json::{json, Map, Value};

    fn call(tool: &str, arguments: &[(&str, &str)]) -> Call {
        let arguments: Map<String, Value> = arguments
            .iter()
            .map(|(name, value)| ((*name).to_string(), json!(value)))
            .collect();
        Call {
            tool: tool.to_string(),
            arguments,
        }
    }

    fn asking(question: &str) -> Request<'_> {
        Request {
            question,
            earlier: None,
            selection: None,
            last_answer: None,
        }
    }

    fn kept(call: Call, request: &Request<'_>) -> Vec<Call> {
        grounded_calls(RequestKind::Order, vec![call], request)
    }

    #[test]
    fn a_marker_or_a_pointing_word_becomes_the_text_it_points_at() {
        let request = Request {
            selection: Some("two eggs, flour"),
            ..asking("Garde ça dans mes notes")
        };

        for content in ["{{selection}}", "ça", "Ce texte", "{{answer}}"] {
            assert_eq!(
                kept(
                    call("create_note", &[("title", ""), ("content", content)]),
                    &request
                ),
                [call(
                    "create_note",
                    &[("title", ""), ("content", "two eggs, flour")]
                )],
                "{content}"
            );
        }
    }

    #[test]
    fn the_answer_and_the_selection_are_told_apart() {
        let request = Request {
            selection: Some("selected"),
            last_answer: Some("answered"),
            ..asking("Put your answer in a note")
        };

        let calls = kept(call("create_note", &[("content", "{{answer}}")]), &request);

        assert_eq!(calls, [call("create_note", &[("content", "answered")])]);
    }

    #[test]
    fn pointing_at_nothing_runs_nothing() {
        let request = asking("Save this as a note");
        assert!(kept(
            call("create_note", &[("content", "{{selection}}")]),
            &request
        )
        .is_empty());
        assert!(kept(call("create_note", &[("content", "this")]), &request).is_empty());
    }

    #[test]
    fn a_remark_never_becomes_a_note_or_an_app() {
        let expense = asking("Il faut que je crée une note de frais");
        assert!(kept(
            call(
                "create_note",
                &[("title", "Note de frais"), ("content", "")]
            ),
            &expense
        )
        .is_empty());

        let copied = asking("Are you sure?");
        assert!(kept(
            call("create_note", &[("content", "are you sure?")]),
            &copied
        )
        .is_empty());

        let shop = asking("Il faudrait ouvrir une nouvelle boutique à Lyon");
        assert!(kept(call("open_application", &[("name", "Google Maps")]), &shop).is_empty());
    }

    #[test]
    fn an_app_named_in_another_language_still_opens() {
        let request = asking("Ouvre la calculatrice");
        assert_eq!(
            kept(
                call("open_application", &[("name", "Calculator")]),
                &request
            )
            .len(),
            1
        );
    }

    #[test]
    fn a_question_leaves_the_computer_only_when_the_user_names_the_web() {
        let searched = |question: &str| {
            let search = call("search_web", &[("query", "words")]);
            !grounded_calls(RequestKind::Lookup, vec![search], &asking(question)).is_empty()
        };

        assert!(!searched("Who won the 1998 World Cup?"));
        assert!(!searched("Quel temps fait-il demain ?"));
        for asked in [
            "Google the best ramen in Kyoto",
            "Search online for a plumber near me",
            "Cherche des vols pour Lisbonne sur le web",
            "Cherche un plombier en ligne",
        ] {
            assert!(searched(asked), "{asked}");
        }
    }

    #[test]
    fn only_a_site_the_user_named_opens() {
        let site = || call("open_website", &[("url", "https://www.github.com")]);
        assert_eq!(kept(site(), &asking("Go to GitHub")).len(), 1);
        assert!(kept(site(), &asking("Go to my site")).is_empty());
        assert!(kept(site(), &asking("Send it to www or com")).is_empty());
    }
}
