//! A double Shift is easy to press by accident, and Ctrl+C stops whatever runs in a terminal.

/// Editors with a terminal inside, which Windows reports under the same process as their text.
const EDITORS_WITH_A_TERMINAL: &[&str] = &[
    "antigravity",
    "clion64",
    "code",
    "code - insiders",
    "cursor",
    "datagrip64",
    "devenv",
    "goland64",
    "idea64",
    "kiro",
    "phpstorm64",
    "positron",
    "pycharm64",
    "rider64",
    "rubymine64",
    "rustrover64",
    "studio64",
    "trae",
    "vscodium",
    "webstorm64",
    "windsurf",
    "zed",
];

pub(super) fn has_a_terminal_inside(process_name: &str) -> bool {
    let name = process_name.to_ascii_lowercase();
    let name = name.strip_suffix(".exe").unwrap_or(&name);
    EDITORS_WITH_A_TERMINAL.contains(&name)
}

#[cfg(test)]
mod tests {
    use super::has_a_terminal_inside;

    #[test]
    fn a_double_shift_never_copies_where_it_could_stop_a_running_command() {
        for name in [
            "Code.exe",
            "Code - Insiders.exe",
            "Cursor.exe",
            "idea64.exe",
        ] {
            assert!(has_a_terminal_inside(name), "{name}");
        }
    }

    #[test]
    fn other_apps_still_answer_the_copy_shortcut() {
        for name in ["chrome.exe", "WINWORD.EXE", "notepad.exe", ""] {
            assert!(!has_a_terminal_inside(name), "{name}");
        }
    }
}
