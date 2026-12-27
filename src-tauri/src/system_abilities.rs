//! What this system lets Echo do: the features ask here before acting, and the screens before promising.

use serde::Serialize;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemAbilities {
    /// Into other apps. Where it is false, a text can only be left on the clipboard.
    pub can_paste: bool,
    /// Where it is false, Polish and Chat work on the text copied last.
    pub can_read_selections: bool,
    pub can_record_typed_text: bool,
    pub can_run_voice_commands: bool,
    pub can_save_with_double_shift: bool,
}

struct System {
    is_linux: bool,
    is_mac: bool,
    is_wayland: bool,
}

impl SystemAbilities {
    pub fn of_this_system() -> Self {
        Self::of(&System {
            is_linux: cfg!(target_os = "linux"),
            is_mac: cfg!(target_os = "macos"),
            is_wayland: crate::wayland::is_wayland(),
        })
    }

    fn of(system: &System) -> Self {
        // Wayland keeps every app from the keys, the selection and the text fields of the others
        let reaches_other_apps = !system.is_wayland;
        Self {
            can_paste: reaches_other_apps,
            can_read_selections: reaches_other_apps,
            // Only the Mac lists installed apps, and a password manager nobody can exclude must never be recorded
            can_record_typed_text: system.is_mac,
            // Linux has no focus probe, so Echo never learns that no text field has the focus
            can_run_voice_commands: !system.is_linux,
            can_save_with_double_shift: reaches_other_apps,
        }
    }
}

#[tauri::command]
pub fn get_system_abilities() -> SystemAbilities {
    SystemAbilities::of_this_system()
}

#[cfg(test)]
mod tests {
    use super::*;

    const X11: System = System {
        is_linux: true,
        is_mac: false,
        is_wayland: false,
    };

    #[test]
    fn wayland_leaves_echo_only_the_clipboard() {
        let abilities = SystemAbilities::of(&System {
            is_wayland: true,
            ..X11
        });

        assert!(!abilities.can_paste);
        assert!(!abilities.can_read_selections);
        assert!(!abilities.can_save_with_double_shift);
    }

    /// Without a list of apps to exclude, what is typed in a password manager would be kept.
    #[test]
    fn typed_text_is_recorded_only_where_apps_can_be_excluded() {
        let windows = System {
            is_linux: false,
            ..X11
        };
        let mac = System {
            is_mac: true,
            ..windows
        };

        assert!(!SystemAbilities::of(&X11).can_record_typed_text);
        assert!(!SystemAbilities::of(&windows).can_record_typed_text);
        assert!(SystemAbilities::of(&mac).can_record_typed_text);
    }
}
