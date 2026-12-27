//! Finding text by its words, whatever the case or the accents.

/// Letters keep their place, so an index in the folded text is the same index in the original.
fn folded_letter(letter: char) -> char {
    let lower = letter.to_lowercase().next().unwrap_or(letter);
    match lower {
        'à' | 'á' | 'â' | 'ã' | 'ä' | 'å' => 'a',
        'ç' => 'c',
        'è' | 'é' | 'ê' | 'ë' => 'e',
        'ì' | 'í' | 'î' | 'ï' => 'i',
        'ñ' => 'n',
        'ò' | 'ó' | 'ô' | 'õ' | 'ö' => 'o',
        'ù' | 'ú' | 'û' | 'ü' => 'u',
        'ý' | 'ÿ' => 'y',
        '’' => '\'',
        other => other,
    }
}

pub(crate) fn folded(text: &str) -> String {
    text.chars().map(folded_letter).collect()
}

/// Too common to tell two texts apart, in English and in French.
const COMMON_WORDS: &[&str] = &[
    "about", "all", "and", "any", "are", "aux", "avec", "ce", "ces", "cette", "comment", "dans",
    "de", "des", "did", "dit", "do", "du", "elle", "en", "est", "et", "for", "from", "had", "has",
    "have", "il", "in", "is", "it", "je", "la", "last", "le", "les", "ma", "mes", "mon", "my",
    "notre", "nous", "of", "on", "or", "ou", "our", "par", "pour", "qu", "que", "qui", "quoi",
    "said", "say", "ses", "son", "sur", "that", "the", "this", "to", "un", "une", "was", "we",
    "what", "when", "where", "who", "with", "you",
];

pub(crate) fn search_words(query: &str) -> Vec<String> {
    let mut words: Vec<String> = folded(query)
        .split(|c: char| !c.is_alphanumeric())
        .filter(|word| word.chars().count() > 1 && !COMMON_WORDS.contains(word))
        .map(str::to_string)
        .collect();
    words.sort_unstable();
    words.dedup();
    words
}

/// "contracts" finds "contract": a small model often adds or drops the plural.
fn stem(word: &str) -> &str {
    if word.chars().count() > 3 {
        word.trim_end_matches('s')
    } else {
        word
    }
}

fn own_words(folded: &str) -> Vec<&str> {
    folded
        .split(|c: char| !c.is_alphanumeric())
        .filter(|word| !word.is_empty())
        .collect()
}

/// Whether every word is one of the title's own: "work" names "Work log", never "Workout".
pub(crate) fn title_has_words(title: &str, words: &[String]) -> bool {
    let title = folded(title);
    let own = own_words(&title);
    words
        .iter()
        .all(|word| own.iter().any(|candidate| stem(candidate) == stem(word)))
}

/// How many of the words the text holds, at the start of one of its own words.
pub(crate) fn words_found(words: &[String], text: &str) -> usize {
    let text = folded(text);
    let own = own_words(&text);
    words
        .iter()
        .filter(|word| {
            own.iter()
                .any(|candidate| candidate.starts_with(stem(word)))
        })
        .count()
}

/// The passage around the first word found, cut to `limit` characters.
pub(crate) fn excerpt(words: &[String], text: &str, limit: usize) -> String {
    let letters: Vec<char> = text.chars().collect();
    if letters.len() <= limit {
        return text.trim().to_string();
    }
    let lookup = folded(text);
    let first = words
        .iter()
        .filter_map(|word| lookup.find(stem(word)))
        .min()
        .map_or(0, |byte| lookup[..byte].chars().count());
    let start = first.saturating_sub(limit / 4).min(letters.len() - limit);
    let end = start + limit;
    let passage: String = letters[start..end].iter().collect();
    format!(
        "{}{}{}",
        if start > 0 { "…" } else { "" },
        passage.trim(),
        if end < letters.len() { "…" } else { "" }
    )
}

#[cfg(test)]
mod tests {
    use super::{excerpt, search_words, words_found};

    #[test]
    fn a_search_ignores_case_accents_and_small_words() {
        let words = search_words("Qu'est-ce que j'ai dit sur les Contrats signés ?");
        assert!(words.contains(&"contrats".to_string()));
        assert!(!words.contains(&"les".to_string()));
        assert_eq!(words_found(&words, "Le contrat est signe."), 2);
        assert_eq!(words_found(&words, "Rien à voir."), 0);
    }

    #[test]
    fn a_word_is_found_at_its_start_not_inside_another() {
        let words = search_words("art");
        assert_eq!(words_found(&words, "The artist left."), 1);
        assert_eq!(words_found(&words, "We start now."), 0);
    }

    #[test]
    fn a_long_text_is_cut_around_the_word_and_keeps_its_accents() {
        let text = format!(
            "{} Le budget été est validé. {}",
            "é".repeat(400),
            "à".repeat(400)
        );
        let passage = excerpt(&search_words("budget"), &text, 80);
        assert!(passage.contains("budget été est validé"), "{passage}");
        assert!(passage.starts_with('…') && passage.ends_with('…'));
        assert!(passage.chars().count() <= 82);
    }

    #[test]
    fn a_long_text_without_the_word_shows_its_beginning() {
        let text = format!("Start {}", "x ".repeat(200));
        assert!(excerpt(&search_words("budget"), &text, 40).starts_with("Start"));
    }
}
