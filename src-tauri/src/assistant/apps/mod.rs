//! Opens an installed app by the name a person gives it.

#[cfg(target_os = "linux")]
mod linux;
#[cfg(target_os = "macos")]
mod macos;
mod matching;
#[cfg(target_os = "windows")]
mod windows;

#[cfg(target_os = "linux")]
use linux as platform;
#[cfg(target_os = "macos")]
use macos as platform;
#[cfg(target_os = "windows")]
use windows as platform;

use anyhow::{Context, Result};

/// `id` is what the system launches: a bundle path, an AppUserModelID or a desktop file.
#[derive(Clone, Debug)]
struct InstalledApp {
    name: String,
    id: String,
}

/// Only what the system lists as an app opens: a spoken name must never run a program from the PATH.
fn open_installed(wanted: &str) -> Result<String> {
    let installed = platform::installed_apps()?;
    let app = matching::closest(wanted, &installed, |app| &app.name)
        .context("no installed app has that name")?;
    platform::launch(app).with_context(|| format!("{} didn’t open", app.name))?;
    Ok(app.name.clone())
}

/// Gives back the name of the app that opened, which may be longer than the one asked for.
pub(super) async fn open(wanted: String) -> Result<String> {
    tauri::async_runtime::spawn_blocking(move || open_installed(wanted.trim()))
        .await
        .context("the app launcher stopped")?
}

#[cfg(test)]
mod tests {
    use super::{open_installed, platform};

    #[test]
    fn this_computer_lists_the_apps_it_has() -> anyhow::Result<()> {
        // a build machine without a desktop has none to list
        if cfg!(target_os = "macos") {
            let installed = platform::installed_apps()?;
            assert!(installed.iter().any(|app| app.id.ends_with("/Safari.app")));
        }
        Ok(())
    }

    #[test]
    fn a_program_that_is_not_an_app_never_runs() {
        assert!(open_installed("shutdown").is_err());
    }
}
