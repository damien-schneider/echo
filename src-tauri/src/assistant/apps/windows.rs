use anyhow::{ensure, Context, Result};
use serde::Deserialize;
use std::process::{Command, Output};

use super::InstalledApp;
use crate::process_window::without_console_window;

/// The Start menu's own list: desktop programs and Store apps, under the names Windows shows.
const LIST_START_APPS: &str = "[Console]::OutputEncoding = [Text.Encoding]::UTF8; \
     ConvertTo-Json -Compress -InputObject @(Get-StartApps | Select-Object Name, AppID)";

#[derive(Deserialize)]
struct StartApp {
    #[serde(rename = "Name")]
    name: String,
    #[serde(rename = "AppID")]
    app_id: String,
}

fn powershell(script: &str) -> Result<Output> {
    let mut command = Command::new("powershell");
    command.args(["-NoProfile", "-NonInteractive", "-Command", script]);
    without_console_window(&mut command)
        .output()
        .context("Windows PowerShell didn’t start")
}

pub(super) fn installed_apps() -> Result<Vec<InstalledApp>> {
    let output = powershell(LIST_START_APPS)?;
    ensure!(
        output.status.success(),
        "Windows didn’t list its apps: {}",
        String::from_utf8_lossy(&output.stderr).trim()
    );
    let apps: Vec<StartApp> =
        serde_json::from_slice(&output.stdout).context("Windows listed its apps unreadably")?;
    Ok(apps
        .into_iter()
        .map(|app| InstalledApp {
            name: app.name,
            id: app.app_id,
        })
        .collect())
}

/// Explorer hands the id to the shell and exits with 1 even when the app opens.
pub(super) fn launch(app: &InstalledApp) -> Result<()> {
    Command::new("explorer.exe")
        .arg(format!("shell:AppsFolder\\{}", app.id))
        .spawn()?;
    Ok(())
}
