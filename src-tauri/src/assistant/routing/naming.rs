use crate::assistant::words::folded;

/// Speech to text ends an order the way it ends a sentence.
const SENTENCE_END: [char; 4] = ['.', '!', '?', '…'];

/// A tool named outright runs as named, whatever the model would have made of it.
/// Gives the words that follow the name: "call Ana" in "New task: call Ana".
pub(in crate::assistant) fn words_after_name<'a>(question: &'a str, name: &str) -> Option<&'a str> {
    let question = question.trim();
    let names_it = |said: &str| folded(said.trim()) == folded(name.trim());
    if names_it(question) || names_it(question.trim_end_matches(SENTENCE_END)) {
        return Some("");
    }
    question
        .match_indices(':')
        .find(|(end, _)| names_it(&question[..*end]))
        .map(|(end, colon)| question[end + colon.len()..].trim())
}

#[cfg(test)]
mod tests {
    use super::words_after_name;

    #[test]
    fn a_name_alone_is_the_whole_request() {
        for said in [
            "Start my day",
            " start my day ",
            "Start my day.",
            "START MY DAY!",
        ] {
            assert_eq!(words_after_name(said, "Start my day"), Some(""), "{said}");
        }
        assert_eq!(
            words_after_name("debut de journee", "Début de journée"),
            Some("")
        );
    }

    #[test]
    fn words_after_a_colon_are_kept_as_written() {
        assert_eq!(
            words_after_name("new task: Call Ana at 10:30.", "New task"),
            Some("Call Ana at 10:30.")
        );
        assert_eq!(words_after_name("New task :", "New task"), Some(""));
        assert_eq!(
            words_after_name("Work: focus: two hours", "Work: focus"),
            Some("two hours")
        );
    }

    #[test]
    fn a_sentence_that_only_mentions_the_name_is_left_to_the_model() {
        for said in [
            "How do I start my day?",
            "Start my day with a poem about coffee",
            "New tasks: call Ana",
            "",
        ] {
            assert_eq!(words_after_name(said, "Start my day"), None, "{said}");
            assert_eq!(words_after_name(said, "New task"), None, "{said}");
        }
    }
}
