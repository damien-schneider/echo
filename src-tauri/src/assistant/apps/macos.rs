use anyhow::{ensure, Context, Result};
use objc2_foundation::{NSFileManager, NSString};
use std::path::{Path, PathBuf};
use std::process::Command;

use super::InstalledApp;

const SHARED_FOLDERS: [&str; 3] = [
    "/Applications",
    "/System/Applications",
    "/System/Library/CoreServices",
];

fn is_app(path: &Path) -> bool {
    path.extension().is_some_and(|extension| extension == "app")
}

fn entries(folder: &Path) -> Vec<PathBuf> {
    let Ok(entries) = std::fs::read_dir(folder) else {
        return Vec::new();
    };
    entries.flatten().map(|entry| entry.path()).collect()
}

/// Utilities and vendor suites sit one folder down.
fn apps_in(folder: &Path) -> Vec<PathBuf> {
    let (mut apps, others): (Vec<_>, Vec<_>) =
        entries(folder).into_iter().partition(|path| is_app(path));
    for subfolder in others.iter().filter(|path| path.is_dir()) {
        apps.extend(entries(subfolder).into_iter().filter(|path| is_app(path)));
    }
    apps
}

/// "Calculatrice" on a French Mac, whose bundle is still Calculator.app.
fn localized_name(path: &str) -> String {
    let shown = NSFileManager::defaultManager()
        .displayNameAtPath(&NSString::from_str(path))
        .to_string();
    shown.trim_end_matches(".app").to_string()
}

/// Both names of an app are listed: people say either.
fn names_of(path: &Path) -> Vec<InstalledApp> {
    let (Some(id), Some(bundle)) = (
        path.to_str(),
        path.file_stem().and_then(|name| name.to_str()),
    ) else {
        return Vec::new();
    };
    let localized = localized_name(id);
    let mut names = vec![localized];
    if names[0] != bundle {
        names.push(bundle.to_string());
    }
    names
        .into_iter()
        .map(|name| InstalledApp {
            name,
            id: id.to_string(),
        })
        .collect()
}

pub(super) fn installed_apps() -> Result<Vec<InstalledApp>> {
    let home = std::env::var_os("HOME").context("the home folder is unknown")?;
    let folders = SHARED_FOLDERS
        .iter()
        .map(PathBuf::from)
        .chain([Path::new(&home).join("Applications")]);
    Ok(folders
        .flat_map(|folder| apps_in(&folder))
        .flat_map(|path| names_of(&path))
        .collect())
}

pub(super) fn launch(app: &InstalledApp) -> Result<()> {
    let output = Command::new("open").arg(&app.id).output()?;
    ensure!(
        output.status.success(),
        "{}",
        String::from_utf8_lossy(&output.stderr).trim().to_string()
    );
    Ok(())
}
