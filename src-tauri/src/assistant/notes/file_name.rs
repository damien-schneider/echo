const LONGEST_TITLE: usize = 100;
/// Linux refuses file names over 255 bytes, and " 1000.txt" may follow the title.
const LONGEST_TITLE_IN_BYTES: usize = 240;
const WORDS_IN_A_DERIVED_TITLE: usize = 6;

/// Windows keeps these names for devices, whatever the extension.
const DEVICE_NAMES: [&str; 4] = ["con", "prn", "aux", "nul"];

fn is_device_name(title: &str) -> bool {
    let lower = title.to_lowercase();
    let numbered_port = ["com", "lpt"].iter().any(|port| {
        lower
            .strip_prefix(port)
            .is_some_and(|rest| rest.len() == 1 && rest.chars().all(|c| c.is_ascii_digit()))
    });
    numbered_port || DEVICE_NAMES.contains(&lower.as_str())
}

fn shortened(title: &str) -> &str {
    let end = title
        .char_indices()
        .map(|(start, letter)| start + letter.len_utf8())
        .take(LONGEST_TITLE)
        .take_while(|end| *end <= LONGEST_TITLE_IN_BYTES)
        .last();
    &title[..end.unwrap_or_default()]
}

/// A title every system accepts as a file name, so notes survive a move from one computer to another.
fn allowed_title(title: &str) -> String {
    let spaced: String = title
        .chars()
        .map(|c| {
            if c.is_control() || r#"/\<>:"|?*"#.contains(c) {
                ' '
            } else {
                c
            }
        })
        .collect();
    let words: Vec<&str> = spaced.split_whitespace().collect();
    let title = words.join(" ");
    // Windows drops trailing dots and spaces, and a leading dot hides the file elsewhere
    let bare = shortened(&title).trim_matches(|c: char| c == '.' || c.is_whitespace());
    if is_device_name(bare) {
        return format!("{bare} note");
    }
    bare.to_string()
}

fn first_words(content: &str) -> String {
    let line = content
        .lines()
        .find(|line| !line.trim().is_empty())
        .unwrap_or_default();
    line.split_whitespace()
        .take(WORDS_IN_A_DERIVED_TITLE)
        .collect::<Vec<_>>()
        .join(" ")
}

/// A note the user left untitled takes its first words.
pub(super) fn note_title(title: &str, content: &str) -> String {
    [title, &first_words(content), "Note"]
        .into_iter()
        .map(allowed_title)
        .find(|title| !title.is_empty())
        .unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::note_title;

    #[test]
    fn a_title_no_system_refuses_is_kept_as_written() {
        assert_eq!(note_title("Idées été 2027", ""), "Idées été 2027");
    }

    #[test]
    fn what_windows_or_a_path_would_refuse_leaves_the_title() {
        assert_eq!(note_title("Call: 10/12 <draft>?", ""), "Call 10 12 draft");
        assert_eq!(note_title("../../secrets", ""), "secrets");
        assert_eq!(note_title("Budget...", ""), "Budget");
        assert_eq!(note_title("line\nbreak", ""), "line break");
        assert_eq!(note_title("CON", ""), "CON note");
        assert_eq!(note_title("lpt1", ""), "lpt1 note");
        assert_eq!(note_title("Contract", ""), "Contract");
    }

    #[test]
    fn an_untitled_note_takes_its_first_words() {
        assert_eq!(
            note_title(" ", "\nCall the plumber on Thursday morning before nine"),
            "Call the plumber on Thursday morning"
        );
        assert_eq!(note_title("???", "***"), "Note");
    }

    #[test]
    fn a_very_long_title_stays_a_valid_file_name() {
        assert_eq!(note_title(&"é".repeat(500), "").chars().count(), 100);
    }
}
