//! What the user already said: found by its words, handed to the model with its source.

use chrono::{DateTime, Local};

use super::words::{excerpt, search_words, words_found};

const MOST_PASSAGES: usize = 4;
/// Shares the chat's context with the question, the selection and earlier turns.
const PASSAGE_LENGTH: usize = 420;

/// Naming the kind of text searched says nothing about its content.
const RECENT_WORDS: &[&str] = &[
    "appel",
    "call",
    "derniere",
    "dernier",
    "dictation",
    "dictations",
    "dictee",
    "latest",
    "meeting",
    "meetings",
    "recent",
    "recente",
    "reunion",
    "reunions",
    "summary",
    "resume",
];

#[derive(Clone, Debug, PartialEq, Eq)]
pub(super) struct Passage {
    pub(super) source: String,
    pub(super) text: String,
}

/// A stored text, before anyone knows whether it matters.
pub(super) struct Said {
    pub(super) title: Option<String>,
    /// Seconds since 1970.
    pub(super) at: i64,
    pub(super) text: String,
}

fn day_said(at: i64) -> String {
    DateTime::from_timestamp(at, 0).map_or_else(
        || "an unknown day".to_string(),
        |time| time.with_timezone(&Local).format("%-d %B %Y").to_string(),
    )
}

fn source_of(said: &Said) -> String {
    let day = day_said(said.at);
    match &said.title {
        Some(title) => format!("{title}, {day}"),
        None => day,
    }
}

fn telling_words(query: &str) -> Vec<String> {
    search_words(query)
        .into_iter()
        .filter(|word| !RECENT_WORDS.contains(&word.as_str()))
        .collect()
}

/// Best match first, latest first between equals. "My last meeting" names no word: the latest is it.
pub(super) fn passages(query: &str, mut everything: Vec<Said>) -> Vec<Passage> {
    everything.sort_by_key(|said| std::cmp::Reverse(said.at));
    let words = telling_words(query);
    if words.is_empty() {
        everything.truncate(1);
    }
    let mut found: Vec<(usize, Passage)> = everything
        .iter()
        .filter_map(|said| {
            let title = said.title.as_deref().unwrap_or_default();
            let matching = words_found(&words, &format!("{title} {}", said.text));
            let length = if words.is_empty() {
                PASSAGE_LENGTH * MOST_PASSAGES
            } else {
                PASSAGE_LENGTH
            };
            (matching > 0 || words.is_empty()).then(|| {
                let passage = Passage {
                    source: source_of(said),
                    text: excerpt(&words, &said.text, length),
                };
                (matching, passage)
            })
        })
        .collect();
    found.sort_by_key(|(matching, _)| std::cmp::Reverse(*matching));
    found
        .into_iter()
        .map(|(_, passage)| passage)
        .take(MOST_PASSAGES)
        .collect()
}

#[cfg(test)]
mod tests {
    use super::{passages, Said};

    fn said(title: Option<&str>, at: i64, text: &str) -> Said {
        Said {
            title: title.map(str::to_string),
            at,
            text: text.to_string(),
        }
    }

    fn texts(query: &str, everything: Vec<Said>) -> Vec<String> {
        passages(query, everything)
            .into_iter()
            .map(|passage| passage.text)
            .collect()
    }

    #[test]
    fn the_best_match_comes_first_then_the_latest() {
        let everything = vec![
            said(None, 100, "The contract is late"),
            said(None, 300, "The contract mentions the rent"),
            said(None, 200, "Rent and contract, signed"),
            said(None, 400, "Buy milk"),
        ];

        assert_eq!(
            texts("what did I say about the rent contract", everything),
            [
                "The contract mentions the rent",
                "Rent and contract, signed",
                "The contract is late"
            ]
        );
    }

    #[test]
    fn asking_for_the_last_meeting_finds_the_latest_one_only() {
        let everything = vec![
            said(Some("Hiring"), 100, "We hire two people"),
            said(Some("Pricing"), 200, "Nine euros a month"),
        ];

        assert_eq!(
            texts("ma dernière réunion", everything),
            ["Nine euros a month"]
        );
    }

    #[test]
    fn a_passage_names_where_it_was_said() {
        let everything = vec![said(Some("Weekly sync"), 1_765_540_800, "Ship on Friday")];

        let found = passages("ship", everything);

        assert!(found[0].source.starts_with("Weekly sync, "));
        assert!(
            found[0].source.ends_with(" December 2025"),
            "{}",
            found[0].source
        );
    }

    #[test]
    fn words_nobody_said_find_nothing() {
        assert!(passages("visa", vec![said(None, 1, "Buy milk")]).is_empty());
        assert!(passages("last", Vec::new()).is_empty());
    }
}
