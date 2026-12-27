//! Hands links, folders and apps over to the rest of the system.

use anyhow::{ensure, Context, Result};
use reqwest::Url;
use std::path::Path;
use tauri::AppHandle;

/// A link on a page may come from the language model, so nothing local opens.
fn page_link(link: &str) -> Result<Url> {
    let url = Url::parse(link).context("this is not a link")?;
    ensure!(
        matches!(url.scheme(), "http" | "https" | "mailto" | "tel"),
        "Echo doesn’t open {} links from here",
        url.scheme()
    );
    Ok(url)
}

#[tauri::command]
pub(crate) fn open_page_link(app: AppHandle, link: String) -> Result<(), String> {
    page_link(&link)
        .and_then(|url| open_link(&app, url.as_str()))
        .map_err(|error| format!("{error:#}"))
}

#[cfg(not(target_os = "linux"))]
pub(crate) fn open_link(app: &AppHandle, link: &str) -> Result<()> {
    use tauri_plugin_opener::OpenerExt;
    Ok(app.opener().open_url(link, None::<&str>)?)
}

/// The opener plugin would pass Echo's whole environment on.
#[cfg(target_os = "linux")]
pub(crate) fn open_link(_app: &AppHandle, link: &str) -> Result<()> {
    use gtk::gio;
    Ok(gio::AppInfo::launch_default_for_uri(
        link,
        Some(&launch_context()),
    )?)
}

#[cfg(not(target_os = "linux"))]
pub(crate) fn open_folder(app: &AppHandle, folder: &Path) -> Result<()> {
    use tauri_plugin_opener::OpenerExt;
    Ok(app
        .opener()
        .open_path(folder.to_string_lossy(), None::<&str>)?)
}

#[cfg(target_os = "linux")]
pub(crate) fn open_folder(app: &AppHandle, folder: &Path) -> Result<()> {
    use gtk::gio::{self, prelude::*};
    open_link(app, &gio::File::for_path(folder).uri())
}

/// What an AppImage sets for itself, and what breaks the apps it starts.
#[cfg(any(target_os = "linux", test))]
const APPIMAGE_VARIABLES: [&str; 11] = [
    "GDK_BACKEND",
    "GDK_PIXBUF_MODULE_FILE",
    "GIO_EXTRA_MODULES",
    "GSETTINGS_SCHEMA_DIR",
    "GTK_DATA_PREFIX",
    "GTK_EXE_PREFIX",
    "GTK_IM_MODULE_FILE",
    "GTK_PATH",
    "GTK_THEME",
    "LD_LIBRARY_PATH",
    "PYTHONHOME",
];

/// Only what Echo or its AppImage set: a value the user chose is meant for every app.
#[cfg(any(target_os = "linux", test))]
fn variables_kept_from_apps(
    runs_from_appimage: bool,
    echo_chose_backend: bool,
) -> Vec<&'static str> {
    let mut variables = Vec::new();
    if runs_from_appimage {
        variables.extend(APPIMAGE_VARIABLES);
    }
    if echo_chose_backend {
        variables.extend(crate::wayland::BACKEND_VARIABLES);
    }
    variables
}

#[cfg(any(target_os = "linux", test))]
fn without_folder(paths: &str, folder: &str) -> String {
    paths
        .split(':')
        .filter(|path| !Path::new(path).starts_with(folder))
        .collect::<Vec<_>>()
        .join(":")
}

#[cfg(target_os = "linux")]
pub(crate) fn launch_context() -> gtk::gio::AppLaunchContext {
    use gtk::gio::{self, prelude::*};

    let context = gio::AppLaunchContext::new();
    let appimage_folder = std::env::var("APPDIR").ok();
    let echo_chose_backend = crate::wayland::echo_chose_gdk_backend();
    for variable in variables_kept_from_apps(appimage_folder.is_some(), echo_chose_backend) {
        context.unsetenv(variable);
    }
    for variable in ["PATH", "XDG_DATA_DIRS"] {
        if let (Some(folder), Ok(paths)) = (&appimage_folder, std::env::var(variable)) {
            context.setenv(variable, without_folder(&paths, folder));
        }
    }
    context
}

#[cfg(test)]
mod tests {
    use super::{page_link, variables_kept_from_apps, without_folder, APPIMAGE_VARIABLES};
    use crate::wayland::BACKEND_VARIABLES;

    #[test]
    fn a_link_in_an_answer_opens_a_site_or_a_message_and_nothing_on_the_computer() {
        for link in ["https://example.com/a", "mailto:paul@example.com"] {
            assert!(page_link(link).is_ok(), "{link}");
        }
        for link in [
            "file:///etc/passwd",
            "javascript:alert(1)",
            "smb://host",
            "notes",
        ] {
            assert!(page_link(link).is_err(), "{link}");
        }
    }

    #[test]
    fn a_backend_the_user_set_reaches_the_apps_echo_opens() {
        assert!(variables_kept_from_apps(false, false).is_empty());
    }

    #[test]
    fn a_backend_echo_chose_for_itself_stays_with_echo() {
        assert_eq!(variables_kept_from_apps(false, true), BACKEND_VARIABLES);
    }

    #[test]
    fn an_appimage_keeps_all_its_own_variables() {
        assert_eq!(variables_kept_from_apps(true, false), APPIMAGE_VARIABLES);
    }

    #[test]
    fn a_launched_app_keeps_the_systems_folders_and_loses_the_appimages() {
        assert_eq!(
            without_folder(
                "/tmp/.mount_Echo/usr/share:/usr/local/share:/usr/share",
                "/tmp/.mount_Echo"
            ),
            "/usr/local/share:/usr/share"
        );
    }
}
