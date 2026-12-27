//! Shortcuts register before any window exists, so a combo already held by another process parks its failure here.

use serde::Serialize;
use std::sync::Mutex;
use tauri::{AppHandle, Emitter, Manager};

#[cfg(any(target_os = "linux", test))]
use crate::settings::ShortcutBinding;

pub const SHORTCUT_REGISTRATION_FAILED_EVENT: &str = "shortcut-registration-failed";
/// An open settings page stops showing a reason that no longer holds.
const SHORTCUT_FAILURE_CLEARED_EVENT: &str = "shortcut-failure-cleared";

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ShortcutFailure {
    pub binding_id: String,
    pub binding: String,
    pub reason: String,
    /// The desktop is the problem, so no other keys would work and one message covers them all.
    pub affects_every_shortcut: bool,
}

/// Why a Wayland desktop runs none of Echo's shortcuts.
#[cfg(any(target_os = "linux", test))]
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum PortalFailure {
    /// GNOME before 48 and Sway give apps no way to ask for global shortcuts.
    NoPortal,
    #[cfg_attr(not(target_os = "linux"), allow(dead_code))]
    Refused,
}

#[cfg(any(target_os = "linux", test))]
impl PortalFailure {
    pub fn reason(self) -> &'static str {
        match self {
            Self::NoPortal => "This desktop can’t run app shortcuts. GNOME 48 and KDE Plasma 6 can. To dictate here, set a desktop shortcut that runs: pkill -USR2 echo-app",
            Self::Refused => "Your desktop didn’t allow them. Change one in Dictate › Record to be asked again.",
        }
    }

    pub fn of(self, binding: &ShortcutBinding) -> ShortcutFailure {
        ShortcutFailure {
            binding_id: binding.id.clone(),
            binding: binding.current_binding.clone(),
            reason: self.reason().to_string(),
            affects_every_shortcut: true,
        }
    }
}

#[derive(Default)]
pub struct ShortcutFailures(Mutex<Vec<ShortcutFailure>>);

impl ShortcutFailures {
    fn entries(&self) -> std::sync::MutexGuard<'_, Vec<ShortcutFailure>> {
        self.0
            .lock()
            .unwrap_or_else(|poisoned| poisoned.into_inner())
    }

    /// One failure per binding — a retry replaces the previous one.
    pub fn record(&self, failure: ShortcutFailure) {
        let mut entries = self.entries();
        entries.retain(|entry| entry.binding_id != failure.binding_id);
        entries.push(failure);
    }

    pub fn clear(&self, binding_id: &str) {
        self.entries()
            .retain(|entry| entry.binding_id != binding_id);
    }

    pub fn list(&self) -> Vec<ShortcutFailure> {
        self.entries().clone()
    }
}

pub fn record(app: &AppHandle, failure: ShortcutFailure) {
    let Some(state) = app.try_state::<ShortcutFailures>() else {
        return;
    };
    state.record(failure.clone());
    let _ = app.emit(SHORTCUT_REGISTRATION_FAILED_EVENT, failure);
}

pub fn clear(app: &AppHandle, binding_id: &str) {
    if let Some(state) = app.try_state::<ShortcutFailures>() {
        state.clear(binding_id);
        let _ = app.emit(SHORTCUT_FAILURE_CLEARED_EVENT, binding_id);
    }
}

/// A window that boots after registration reads what it missed.
#[tauri::command]
pub fn get_shortcut_failures(app: AppHandle) -> Vec<ShortcutFailure> {
    app.try_state::<ShortcutFailures>()
        .map(|state| state.list())
        .unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn failure(binding_id: &str, reason: &str) -> ShortcutFailure {
        ShortcutFailure {
            binding_id: binding_id.to_string(),
            binding: "option+space".to_string(),
            reason: reason.to_string(),
            affects_every_shortcut: false,
        }
    }

    /// The signal is the only way left to dictate there, and nothing else in Echo names it.
    #[test]
    fn a_desktop_without_a_shortcuts_portal_is_told_what_works_instead() {
        let binding = ShortcutBinding {
            id: "transcribe".to_string(),
            name: "Dictate".to_string(),
            description: String::new(),
            default_binding: "ctrl+shift+space".to_string(),
            current_binding: "ctrl+shift+space".to_string(),
        };

        let failure = PortalFailure::NoPortal.of(&binding);

        assert!(failure.affects_every_shortcut);
        assert!(failure.reason.contains("GNOME 48"));
        assert!(failure.reason.contains("pkill -USR2 echo-app"));
    }

    #[test]
    fn a_new_app_has_nothing_to_report() {
        assert_eq!(ShortcutFailures::default().list(), Vec::new());
    }

    #[test]
    fn retrying_a_binding_replaces_its_previous_failure() {
        let failures = ShortcutFailures::default();

        failures.record(failure("transcribe", "first"));
        failures.record(failure("transcribe", "second"));

        assert_eq!(failures.list(), vec![failure("transcribe", "second")]);
    }

    #[test]
    fn a_registration_that_works_drops_only_its_own_failure() {
        let failures = ShortcutFailures::default();
        failures.record(failure("transcribe", "taken"));
        failures.record(failure("polish", "taken"));

        failures.clear("transcribe");

        assert_eq!(failures.list(), vec![failure("polish", "taken")]);
    }
}
