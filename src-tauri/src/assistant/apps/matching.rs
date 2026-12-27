use crate::assistant::words::folded;

fn words(name: &str) -> Vec<String> {
    folded(name)
        .split(|c: char| !c.is_alphanumeric())
        .filter(|word| !word.is_empty())
        .map(str::to_string)
        .collect()
}

/// Reads "vs code" in "visual studio code": each word starts the next one, or spells initials.
fn abbreviates(wanted: &[String], name: &[String]) -> bool {
    let Some((first, rest)) = wanted.split_first() else {
        return true;
    };
    (0..name.len()).any(|start| {
        let remaining = &name[start..];
        if remaining[0].starts_with(first.as_str()) && abbreviates(rest, &remaining[1..]) {
            return true;
        }
        let letters: Vec<char> = first.chars().collect();
        letters.len() > 1
            && letters.len() <= remaining.len()
            && letters
                .iter()
                .zip(remaining)
                .all(|(letter, word)| word.starts_with(*letter))
            && abbreviates(rest, &remaining[letters.len()..])
    })
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
enum Closeness {
    Same,
    SameLetters,
    StartsWith,
    Abbreviates,
}

fn closeness(wanted: &str, name: &str) -> Option<Closeness> {
    let (wanted_words, name_words) = (words(wanted), words(name));
    if wanted_words.is_empty() {
        return None;
    }
    if wanted_words == name_words {
        return Some(Closeness::Same);
    }
    if wanted_words.concat() == name_words.concat() {
        return Some(Closeness::SameLetters);
    }
    if name_words.starts_with(&wanted_words) {
        return Some(Closeness::StartsWith);
    }
    abbreviates(&wanted_words, &name_words).then_some(Closeness::Abbreviates)
}

/// The closest name, then the shortest: "Chrome" is Google Chrome before Chrome Remote Desktop Host.
pub(super) fn closest<'a, T>(
    wanted: &str,
    candidates: &'a [T],
    name_of: impl Fn(&T) -> &str,
) -> Option<&'a T> {
    candidates
        .iter()
        .filter_map(|candidate| {
            let name = name_of(candidate);
            Some((closeness(wanted, name)?, name.chars().count(), candidate))
        })
        .min_by_key(|(closeness, length, _)| (*closeness, *length))
        .map(|(_, _, candidate)| candidate)
}

#[cfg(test)]
mod tests {
    use super::closest;

    const INSTALLED: &[&str] = &[
        "App Store",
        "Calculatrice",
        "GitHub Desktop",
        "Google Chrome",
        "Google Chrome Canary",
        "Microsoft Teams",
        "Notes",
        "Réglages Système",
        "Slack",
        "Visual Studio Code",
    ];

    fn found(wanted: &str) -> Option<&'static str> {
        closest(wanted, INSTALLED, |name| name).copied()
    }

    #[test]
    fn an_app_is_found_the_way_people_say_its_name() {
        assert_eq!(found("slack"), Some("Slack"));
        assert_eq!(found("Chrome"), Some("Google Chrome"));
        assert_eq!(found("VS Code"), Some("Visual Studio Code"));
        assert_eq!(found("Github"), Some("GitHub Desktop"));
        assert_eq!(found("git hub desktop"), Some("GitHub Desktop"));
        assert_eq!(found("reglages"), Some("Réglages Système"));
        assert_eq!(found("Teams"), Some("Microsoft Teams"));
    }

    #[test]
    fn a_name_close_to_nothing_installed_opens_nothing() {
        for wanted in ["", "Photoshop", "lack", "Google Maps", "?"] {
            assert_eq!(found(wanted), None, "{wanted}");
        }
    }
}
