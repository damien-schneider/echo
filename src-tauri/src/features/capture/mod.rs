#[cfg(any(target_os = "windows", test))]
mod copy_risk;
mod double_shift;
mod listener;
mod store;

use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;

use chrono::Utc;
use log::{error, warn};
use tauri::{AppHandle, Emitter, Manager, State};

use crate::features::polish::manager::{
    PolishManager, SelectionRead, SELECTION_NEEDS_ACCESSIBILITY,
};
use crate::features::polish::DirectSelection;
use crate::managers::app_context::{FocusedAppProvider, PlatformFocusedAppProvider};
use crate::overlay::{show_notice_overlay, show_tool_overlay, show_warning_overlay, IslandNotice};
use crate::settings;
use crate::system_abilities::SystemAbilities;

pub(crate) use store::{Capture, CaptureStore};

const CAPTURES_UPDATED_EVENT: &str = "captures-updated";
pub(crate) struct CaptureShortcut {
    enabled: Arc<AtomicBool>,
    listening: AtomicBool,
}

impl CaptureShortcut {
    fn new() -> Self {
        Self {
            enabled: Arc::new(AtomicBool::new(false)),
            listening: AtomicBool::new(false),
        }
    }

    /// The global key listener cannot be torn down, so a disabled shortcut keeps it idle instead.
    pub(crate) fn set_enabled(&self, app: &AppHandle, enabled: bool) {
        // Wayland shows a listener only the keys of X11 apps, so Shift would work here and there
        if !SystemAbilities::of_this_system().can_save_with_double_shift {
            return;
        }
        self.enabled.store(enabled, Ordering::SeqCst);
        if enabled && !self.listening.swap(true, Ordering::SeqCst) {
            listener::listen_for_double_shift(app.clone(), self.enabled.clone());
        }
    }
}

pub(crate) fn start(app: &AppHandle) {
    let shortcut = Arc::new(CaptureShortcut::new());
    app.manage(shortcut.clone());

    let enabled = settings::get_settings(app).double_shift_capture_enabled;
    log::info!("[Capture] double-shift capture enabled: {enabled}");
    if enabled {
        shortcut.set_enabled(app, true);
    }
}

fn save_selection(app: &AppHandle) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        if let Some(text) = selected_text(&app).await {
            store_capture(&app, &text);
        }
    });
}

async fn selected_text(app: &AppHandle) -> Option<String> {
    log::info!("[Capture] reading the selection after a double Shift");
    let polish = Arc::clone(app.state::<Arc<PolishManager>>().inner());
    if !copy_shortcut_is_safe() {
        return selected_text_without_copying(app, &polish);
    }
    let generation = polish.begin_selection_read();
    let read = match polish.read_selection(generation).await {
        Ok(read) => read,
        Err(error) => {
            warn!("Double-shift capture could not read the selection: {error:#}");
            show_warning_overlay(app, "Couldn’t read the selection. Try again.");
            return None;
        }
    };
    if matches!(read, SelectionRead::PermissionRequired) {
        show_warning_overlay(app, SELECTION_NEEDS_ACCESSIBILITY);
        return None;
    }
    let text = read.text().ok().flatten();
    if text.is_none() {
        show_notice_overlay(app, IslandNotice::NoTextToSave);
    }
    text
}

/// X11 already holds every selection, so Linux never needs the copy shortcut.
fn copy_shortcut_is_safe() -> bool {
    #[cfg(target_os = "windows")]
    return PlatformFocusedAppProvider
        .current()
        .and_then(|focused| focused.process_name)
        .is_none_or(|name| !copy_risk::has_a_terminal_inside(&name));
    #[cfg(not(target_os = "windows"))]
    return cfg!(not(target_os = "linux"));
}

fn selected_text_without_copying(app: &AppHandle, polish: &PolishManager) -> Option<String> {
    match polish.observe_selected_text() {
        Ok(DirectSelection::Text(text)) => return Some(text),
        Ok(DirectSelection::NothingSelected) => {
            show_notice_overlay(app, IslandNotice::NoTextToSave);
        }
        // X11 names the app holding the selection, while Windows cannot tell an empty one from a silent one
        Ok(DirectSelection::Empty) if cfg!(target_os = "linux") => {
            show_notice_overlay(app, IslandNotice::NoTextToSave);
        }
        unread => {
            warn!("Double-shift capture could not see the selection: {unread:?}");
            show_warning_overlay(
                app,
                "Echo can’t read the selection in this app. Copy it instead.",
            );
        }
    }
    None
}

fn store_capture(app: &AppHandle, text: &str) {
    let focused_application = PlatformFocusedAppProvider
        .current()
        .and_then(|focused| focused.process_name.or(focused.bundle_id));

    match app.state::<Arc<CaptureStore>>().save(
        text,
        focused_application.as_deref(),
        Utc::now().timestamp(),
    ) {
        Ok(_) => {
            let _ = app.emit(CAPTURES_UPDATED_EVENT, ());
            show_tool_overlay(app, "Saved to History");
        }
        Err(error) => {
            error!("Double-shift capture could not be saved: {error:#}");
            show_warning_overlay(app, "Couldn’t save the selection. Try again.");
        }
    }
}

#[tauri::command]
pub(crate) fn get_captures(store: State<'_, Arc<CaptureStore>>) -> Result<Vec<Capture>, String> {
    store.list().map_err(|error| format!("{error:#}"))
}

#[tauri::command]
pub(crate) fn delete_capture(
    app: AppHandle,
    store: State<'_, Arc<CaptureStore>>,
    id: i64,
) -> Result<(), String> {
    store.delete(id).map_err(|error| format!("{error:#}"))?;
    let _ = app.emit(CAPTURES_UPDATED_EVENT, ());
    Ok(())
}

#[tauri::command]
pub(crate) fn change_double_shift_capture_setting(
    app: AppHandle,
    shortcut: State<'_, Arc<CaptureShortcut>>,
    enabled: bool,
) -> Result<(), String> {
    settings::update_settings(&app, |stored| stored.double_shift_capture_enabled = enabled);
    shortcut.set_enabled(&app, enabled);
    Ok(())
}
