//! A long request is shortened for the model, never in what a tool then does with it.

/// Leaves room in the model's 4096 tokens for the tools and the answer.
const LONGEST_REQUEST: usize = 900;
const HALF: usize = LONGEST_REQUEST / 2;
const GAP: &str = " … ";
/// Enough to find where the model started to copy.
const OPENING_LETTERS: usize = 12;

struct Halves {
    head: String,
    middle: String,
    tail: String,
}

fn halves(request: &str) -> Option<Halves> {
    let letters: Vec<char> = request.trim().chars().collect();
    let tail_start = letters.len().checked_sub(HALF)?;
    (letters.len() > LONGEST_REQUEST).then(|| Halves {
        head: letters[..HALF].iter().collect(),
        middle: letters[HALF..tail_start].iter().collect(),
        tail: letters[tail_start..].iter().collect(),
    })
}

/// Keeps both ends: "translate this" comes before a pasted text or after it.
pub(super) fn shortened(request: &str) -> String {
    halves(request).map_or_else(
        || request.trim().to_string(),
        |Halves { head, tail, .. }| format!("{head}{GAP}{tail}"),
    )
}

/// What the model copied across the gap gets back the words it never read.
pub(super) fn with_words_left_out(copied: String, request: &str) -> String {
    let Some(Halves { middle, .. }) = halves(request) else {
        return copied;
    };
    if copied.contains(GAP) {
        return copied.replacen(GAP, &middle, 1);
    }
    if copied.chars().count() <= HALF {
        return copied;
    }
    // it closed the gap by itself: a few words too many beat a text with a hole
    let opening: String = copied.chars().take(OPENING_LETTERS).collect();
    request
        .find(&opening)
        .map_or(copied, |start| request[start..].trim_end().to_string())
}

#[cfg(test)]
mod tests {
    use super::{shortened, with_words_left_out};

    fn long_note() -> String {
        (0..400)
            .map(|word| format!("mot{word} "))
            .collect::<String>()
            .trim()
            .to_string()
    }

    #[test]
    fn a_note_copied_across_the_gap_is_saved_whole() {
        let note = long_note();
        let request = format!("Make a note: {note}");
        let copied = shortened(&request).replacen("Make a note: ", "", 1);

        assert!(copied.len() < note.len() / 2);
        assert_eq!(with_words_left_out(copied, &request), note);
    }

    #[test]
    fn a_gap_the_model_closed_loses_no_words_either() {
        let note = long_note();
        let request = format!("Make a note: {note}");
        let copied = shortened(&request)
            .replacen("Make a note: ", "", 1)
            .replacen(" … ", " ", 1);

        assert_eq!(with_words_left_out(copied, &request), note);
    }

    #[test]
    fn a_few_words_taken_from_a_long_request_stay_a_few_words() {
        let request = format!("{} Save a note: call Paul", long_note());

        assert_eq!(
            with_words_left_out("call Paul".to_string(), &request),
            "call Paul"
        );
    }

    #[test]
    fn an_ellipsis_the_user_wrote_stays_in_a_short_request() {
        let copied = "milk … bread".to_string();
        assert_eq!(
            with_words_left_out(copied.clone(), "Make a note: milk … bread"),
            copied
        );
    }
}
