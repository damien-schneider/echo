use log::warn;
use std::sync::{Mutex, PoisonError};
use tauri::image::Image;
use tauri::menu::{Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::TrayIcon;
use tauri::{AppHandle, Emitter, Manager, Theme, Wry};

#[derive(Clone, Debug, PartialEq)]
pub enum TrayIconState {
    Idle,
    Recording,
    Transcribing,
}

#[derive(Clone, Debug, PartialEq)]
pub enum AppTheme {
    Dark,
    Light,
    Colored,
}

static SHOWN_STATE: Mutex<TrayIconState> = Mutex::new(TrayIconState::Idle);

pub fn get_current_theme(app: &AppHandle) -> AppTheme {
    if cfg!(target_os = "linux") {
        AppTheme::Colored
    } else {
        if let Some(main_window) = app.get_webview_window(crate::startup::MAIN_WINDOW_LABEL) {
            match main_window.theme().unwrap_or(Theme::Dark) {
                Theme::Light => AppTheme::Light,
                Theme::Dark => AppTheme::Dark,
                _ => AppTheme::Dark,
            }
        } else {
            AppTheme::Dark
        }
    }
}

pub fn get_icon_path(theme: AppTheme, state: TrayIconState) -> &'static str {
    match (theme, state) {
        (AppTheme::Dark, TrayIconState::Idle) => "resources/tray_idle.png",
        (AppTheme::Dark, TrayIconState::Recording) => "resources/tray_idle.png",
        (AppTheme::Dark, TrayIconState::Transcribing) => "resources/tray_idle.png",
        (AppTheme::Light, TrayIconState::Idle) => "resources/tray_idle_dark.png",
        (AppTheme::Light, TrayIconState::Recording) => "resources/tray_idle_dark.png",
        (AppTheme::Light, TrayIconState::Transcribing) => "resources/tray_idle_dark.png",
        (AppTheme::Colored, TrayIconState::Idle) => "resources/echo-icon-dark.png",
        (AppTheme::Colored, TrayIconState::Recording) => "resources/echo-icon-dark.png",
        (AppTheme::Colored, TrayIconState::Transcribing) => "resources/echo-icon-dark.png",
    }
}

/// A missing icon file (a bundle swapped by an update) must not take the dictation down with it.
pub fn change_tray_icon(app: &AppHandle, icon: TrayIconState) {
    *SHOWN_STATE.lock().unwrap_or_else(PoisonError::into_inner) = icon.clone();
    let icon_path = get_icon_path(get_current_theme(app), icon.clone());
    match tray_image(app, icon_path) {
        Ok(image) => {
            let _ = app.state::<TrayIcon>().set_icon(Some(image));
        }
        Err(error) => warn!("Tray icon {icon_path} not shown: {error}"),
    }

    update_tray_menu(app, &icon);
}

/// A theme change redraws the state the tray is in, so a live recording keeps its icon.
pub(crate) fn refresh_tray_icon(app: &AppHandle) {
    let shown = SHOWN_STATE
        .lock()
        .unwrap_or_else(PoisonError::into_inner)
        .clone();
    change_tray_icon(app, shown);
}

fn tray_image(app: &AppHandle, icon_path: &str) -> tauri::Result<Image<'static>> {
    let path = app
        .path()
        .resolve(icon_path, tauri::path::BaseDirectory::Resource)?;
    Image::from_path(path)
}

pub fn update_tray_menu(app: &AppHandle, state: &TrayIconState) {
    match build_tray_menu(app, state) {
        Ok(menu) => {
            let tray = app.state::<TrayIcon>();
            let _ = tray.set_menu(Some(menu));
            let _ = tray.set_icon_as_template(true);
        }
        Err(error) => warn!("Tray menu not updated: {error}"),
    }
}

fn build_tray_menu(app: &AppHandle, state: &TrayIconState) -> tauri::Result<Menu<Wry>> {
    #[cfg(target_os = "macos")]
    let (settings_accelerator, quit_accelerator) = (Some("Cmd+,"), Some("Cmd+Q"));
    #[cfg(not(target_os = "macos"))]
    let (settings_accelerator, quit_accelerator) = (Some("Ctrl+,"), Some("Ctrl+Q"));

    // Dev build sits next to an installed Echo in the tray — the menu says which is which.
    let product_label = if cfg!(debug_assertions) {
        "Echo Dev"
    } else {
        "Echo"
    };
    let version_label = format!("{product_label} v{}", env!("CARGO_PKG_VERSION"));
    let version_i = MenuItem::with_id(app, "version", &version_label, false, None::<&str>)?;
    let settings_i = MenuItem::with_id(app, "settings", "Settings…", true, settings_accelerator)?;
    let check_updates_i = MenuItem::with_id(
        app,
        "check_updates",
        "Check for updates…",
        !cfg!(debug_assertions),
        None::<&str>,
    )?;
    let quit_i = MenuItem::with_id(app, "quit", "Quit", true, quit_accelerator)?;
    let top_separator = PredefinedMenuItem::separator(app)?;
    let bottom_separator = PredefinedMenuItem::separator(app)?;

    match state {
        TrayIconState::Recording | TrayIconState::Transcribing => {
            let cancel_i = MenuItem::with_id(app, "cancel", "Cancel", true, None::<&str>)?;
            let cancel_separator = PredefinedMenuItem::separator(app)?;
            Menu::with_items(
                app,
                &[
                    &version_i,
                    &top_separator,
                    &cancel_i,
                    &cancel_separator,
                    &settings_i,
                    &check_updates_i,
                    &bottom_separator,
                    &quit_i,
                ],
            )
        }
        TrayIconState::Idle => Menu::with_items(
            app,
            &[
                &version_i,
                &top_separator,
                &settings_i,
                &check_updates_i,
                &bottom_separator,
                &quit_i,
            ],
        ),
    }
}

/// Main window opens the About dialog, where the check's progress shows.
pub(crate) const OPEN_ABOUT_EVENT: &str = "open-about";

/// A check asked for from the tray shows its progress where the user looks next.
pub(crate) fn check_for_updates(app: &AppHandle) {
    crate::startup::show_main_window(app);
    if let Err(error) = app.emit_to(crate::startup::MAIN_WINDOW_LABEL, OPEN_ABOUT_EVENT, ()) {
        warn!("Failed to open the About dialog: {error}");
    }
    crate::updates::check_in_background(app);
}
