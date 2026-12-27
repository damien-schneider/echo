use anyhow::{Context, Result};
use gtk::gio::{self, prelude::*};

use super::InstalledApp;
use crate::commands::opening::launch_context;

/// The desktop's own list, under its localized names: menus and "Open with" show the same.
pub(super) fn installed_apps() -> Result<Vec<InstalledApp>> {
    Ok(gio::AppInfo::all()
        .into_iter()
        .filter(|app| app.should_show())
        .filter_map(|app| {
            Some(InstalledApp {
                name: app.display_name().to_string(),
                id: app.id()?.to_string(),
            })
        })
        .collect())
}

pub(super) fn launch(app: &InstalledApp) -> Result<()> {
    let desktop_app = gio::AppInfo::all()
        .into_iter()
        .find(|candidate| candidate.id().is_some_and(|id| id == app.id))
        .context("the app was removed")?;
    desktop_app.launch(&[], Some(&launch_context()))?;
    Ok(())
}
