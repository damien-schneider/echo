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
        return AppTheme::Colored;
    }
    let window_theme = app
        .get_webview_window(crate::startup::MAIN_WINDOW_LABEL)
        .and_then(|main_window| main_window.theme().ok());
    icon_theme(taskbar_is_light(), window_theme)
}

/// Windows colours its taskbar apart from its apps: a light app can sit above a dark taskbar.
fn icon_theme(taskbar_is_light: Option<bool>, window_theme: Option<Theme>) -> AppTheme {
    if taskbar_is_light.unwrap_or(window_theme == Some(Theme::Light)) {
        AppTheme::Light
    } else {
        AppTheme::Dark
    }
}

#[cfg(not(target_os = "windows"))]
fn taskbar_is_light() -> Option<bool> {
    None
}

/// Dark when the value is missing: Windows had no light taskbar before it wrote one.
#[cfg(target_os = "windows")]
fn taskbar_is_light() -> Option<bool> {
    use windows::core::w;
    use windows::Win32::System::Registry::{RegGetValueW, HKEY_CURRENT_USER, RRF_RT_REG_DWORD};

    let mut value = 0u32;
    let mut size = std::mem::size_of::<u32>() as u32;
    let read = unsafe {
        RegGetValueW(
            HKEY_CURRENT_USER,
            w!("Software\\Microsoft\\Windows\\CurrentVersion\\Themes\\Personalize"),
            w!("SystemUsesLightTheme"),
            RRF_RT_REG_DWORD,
            None,
            Some(std::ptr::from_mut(&mut value).cast()),
            Some(&mut size),
        )
    };
    Some(read.is_ok() && value == 1)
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

#[cfg(test)]
mod tests {
    use super::{icon_theme, AppTheme};
    use tauri::Theme;

    #[test]
    fn the_icon_follows_the_taskbar_when_it_differs_from_the_app() {
        assert_eq!(icon_theme(Some(false), Some(Theme::Light)), AppTheme::Dark);
        assert_eq!(icon_theme(Some(true), Some(Theme::Dark)), AppTheme::Light);
    }

    #[test]
    fn the_icon_follows_the_app_where_the_taskbar_has_no_colour_of_its_own() {
        assert_eq!(icon_theme(None, Some(Theme::Light)), AppTheme::Light);
        assert_eq!(icon_theme(None, Some(Theme::Dark)), AppTheme::Dark);
        assert_eq!(icon_theme(None, None), AppTheme::Dark);
    }
}
