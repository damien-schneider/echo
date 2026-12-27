use log::{info, warn};
use tauri::AppHandle;

use crate::actions::ACTION_MAP;
use crate::features::shortcut::init::toggle_dictation;
use crate::settings;

pub(super) fn handle_activated(app: &AppHandle, shortcut_id: &str) {
    let Some(action) = ACTION_MAP.get(shortcut_id) else {
        warn!("[Wayland] No action found for shortcut ID: {shortcut_id}");
        return;
    };

    let current_settings = settings::get_settings(app);

    if action.is_one_shot() {
        info!("[Wayland] Waiting for release of one-shot action '{shortcut_id}'");
        return;
    }
    if current_settings.push_to_talk {
        info!("[Wayland] PTT mode: starting action for '{shortcut_id}'");
        action.start(app, shortcut_id, shortcut_id);
        return;
    }
    toggle_dictation(app, shortcut_id, shortcut_id);
}

pub(super) fn handle_deactivated(app: &AppHandle, shortcut_id: &str) {
    let Some(action) = ACTION_MAP.get(shortcut_id) else {
        return;
    };
    let current_settings = settings::get_settings(app);

    if action.is_one_shot() {
        info!("[Wayland] Executing released one-shot action '{shortcut_id}'");
        action.start(app, shortcut_id, shortcut_id);
    } else if current_settings.push_to_talk {
        info!("[Wayland] PTT mode: stopping action for '{shortcut_id}'");
        action.stop(app, shortcut_id, shortcut_id);
    }
}
