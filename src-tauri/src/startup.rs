use std::sync::Mutex;
use std::time::Duration;
use tokio::time;
#[cfg(target_os = "macos")]
// splash must finish closing before elevation drops
const MACOS_WINDOW_FOREGROUND_DELAY_MS: u64 = 200;
// a webview that never boots must not strand the splash on screen forever
const STARTUP_WATCHDOG_MS: u64 = 15_000;
use log::{error, warn};
use tauri::{AppHandle, Emitter, Manager, Runtime, State};

#[derive(Default)]
pub struct StartupState {
    frontend_ready: bool,
    backend_ready: bool,
    start_hidden: bool,
    finished: bool,
}

pub type ManagedStartupState = Mutex<StartupState>;

pub fn show_main_window(app: &AppHandle) {
    if let Some(main_window) = app.get_webview_window(MAIN_WINDOW_LABEL) {
        #[cfg(any(target_os = "linux", target_os = "windows"))]
        {
            if let Err(e) = main_window.set_decorations(false) {
                warn!("Failed to disable window decorations: {}", e);
            }
        }

        #[cfg(target_os = "macos")]
        {
            if let Err(e) = app.set_activation_policy(tauri::ActivationPolicy::Regular) {
                error!("Failed to set activation policy to Regular: {}", e);
            }
            // macOS z-order jumps during splash teardown
            if let Err(e) = main_window.set_always_on_top(true) {
                warn!("Failed to elevate window temporarily: {}", e);
            }
        }

        if let Err(e) = main_window.show() {
            error!("Failed to show window: {}", e);
        }

        if let Err(e) = main_window.set_focus() {
            error!("Failed to focus window: {}", e);
        }

        #[cfg(target_os = "macos")]
        {
            let app_handle = app.clone();
            let window_label = main_window.label().to_string();
            tauri::async_runtime::spawn(async move {
                time::sleep(Duration::from_millis(MACOS_WINDOW_FOREGROUND_DELAY_MS)).await;
                if let Some(window) = app_handle.get_webview_window(&window_label) {
                    if let Err(e) = window.set_always_on_top(false) {
                        warn!("Failed to reset always_on_top: {}", e);
                    }
                    if let Err(e) = window.set_focus() {
                        warn!("Failed to refocus window after elevation reset: {}", e);
                    }
                }
            });
        }
    } else {
        error!("Main window not found.");
    }
}

pub fn show_settings(app: &AppHandle) {
    show_settings_page(app, "general");
}

/// `page` reads "<tab>" or "<tab>/<sub-page>", e.g. "general/island".
pub(crate) fn show_settings_page(app: &AppHandle, page: &str) {
    show_main_window(app);
    if let Err(error) = app.emit_to(MAIN_WINDOW_LABEL, "open-settings-section", page) {
        warn!("Failed to open the settings page {page}: {error}");
    }
}

fn finish_startup_if_ready(app: &AppHandle, state: &mut StartupState) {
    if state.frontend_ready && state.backend_ready && !state.finished {
        state.finished = true;

        if let Some(splash_window) = app.get_webview_window("startup-loading-screen") {
            if let Err(e) = splash_window.close() {
                error!("Failed to close splash window: {}", e);
                let _ = splash_window.hide();
            }
        }

        if !state.start_hidden {
            show_main_window(app);
        }
    }
}

pub fn arm_startup_watchdog(app: &AppHandle) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        time::sleep(Duration::from_millis(STARTUP_WATCHDOG_MS)).await;
        let Some(startup_state) = app.try_state::<ManagedStartupState>() else {
            return;
        };
        let Ok(mut guard) = startup_state.lock() else {
            return;
        };
        if guard.finished {
            return;
        }
        warn!(
            "Startup watchdog fired after {}ms (frontend_ready={}, backend_ready={}) — tearing down the splash anyway",
            STARTUP_WATCHDOG_MS, guard.frontend_ready, guard.backend_ready
        );
        guard.frontend_ready = true;
        guard.backend_ready = true;
        finish_startup_if_ready(&app, &mut guard);
    });
}

pub fn mark_backend_ready(app: &AppHandle) {
    if let Some(startup_state) = app.try_state::<ManagedStartupState>() {
        if let Ok(mut guard) = startup_state.lock() {
            guard.backend_ready = true;
            finish_startup_if_ready(app, &mut guard);
        }
    }
}

pub(crate) const MAIN_WINDOW_LABEL: &str = "main";

/// Config leaves it uncreated: its first commands read state setup has not managed yet.
pub(crate) fn open_main_window<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<()> {
    let config = app
        .config()
        .app
        .windows
        .iter()
        .find(|window| window.label == MAIN_WINDOW_LABEL)
        .ok_or(tauri::Error::WindowNotFound)?
        .clone();
    tauri::WebviewWindowBuilder::from_config(app, &config)?.build()?;
    Ok(())
}

pub fn set_start_hidden(app: &AppHandle, start_hidden: bool) {
    if let Ok(mut startup_state) = app.state::<ManagedStartupState>().lock() {
        startup_state.start_hidden = start_hidden;
    }
}

#[tauri::command]
pub fn mark_frontend_ready(
    app: AppHandle,
    state: State<'_, ManagedStartupState>,
) -> Result<(), String> {
    let mut startup_state = state
        .lock()
        .map_err(|_| "Failed to lock startup state".to_string())?;
    if startup_state.frontend_ready {
        return Ok(());
    }
    startup_state.frontend_ready = true;
    finish_startup_if_ready(&app, &mut startup_state);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::Arc;
    use tauri::test::{mock_builder, mock_context, noop_assets};
    use tauri::utils::config::WindowConfig;

    fn configured_windows() -> Vec<WindowConfig> {
        let config: serde_json::Value =
            serde_json::from_str(include_str!("../tauri.conf.json")).expect("tauri.conf.json");
        serde_json::from_value(config["app"]["windows"].clone()).expect("app.windows")
    }

    #[test]
    fn the_main_window_opens_only_after_setup_manages_the_state_it_reads() {
        let mut context = mock_context(noop_assets());
        context.config_mut().app.windows = configured_windows();
        let main_window_before_and_after_open = Arc::new(Mutex::new(None));
        let seen_in_setup = main_window_before_and_after_open.clone();
        let app = mock_builder()
            .setup(move |app| {
                let before = app.get_webview_window(MAIN_WINDOW_LABEL).is_some();
                open_main_window(app.handle())?;
                let after = app.get_webview_window(MAIN_WINDOW_LABEL).is_some();
                *seen_in_setup.lock().expect("setup record") = Some((before, after));
                Ok(())
            })
            .build(context)
            .expect("mock app");

        app.run_return(|app, event| {
            if matches!(event, tauri::RunEvent::Ready) {
                for window in app.webview_windows().into_values() {
                    window.close().expect("close window");
                }
            }
        });

        let seen = *main_window_before_and_after_open
            .lock()
            .expect("setup record");
        assert_eq!(seen, Some((false, true)));
    }
}
