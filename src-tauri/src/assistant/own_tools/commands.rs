use tauri::AppHandle;

use super::{run, OwnTool, OwnToolPack};
use crate::assistant::BuiltinPack;
use crate::settings;

#[tauri::command]
pub(crate) fn change_disabled_tool_packs(app: AppHandle, packs: Vec<BuiltinPack>) {
    settings::update_settings(&app, |s| s.disabled_tool_packs = packs);
}

#[tauri::command]
pub(crate) fn change_own_tool_packs(app: AppHandle, packs: Vec<OwnToolPack>) -> Result<(), String> {
    packs
        .iter()
        .try_for_each(OwnToolPack::validate)
        .map_err(|error| error.to_string())?;
    settings::update_settings(&app, |s| s.own_tool_packs = packs);
    Ok(())
}

/// Runs a tool as it is written on screen, saved or not.
#[tauri::command]
pub(crate) async fn try_own_tool(
    app: AppHandle,
    tool: OwnTool,
    text: String,
) -> Result<(), String> {
    tool.validate().map_err(|error| error.to_string())?;
    run(&app, &tool, &text)
        .await
        .map_err(|error| format!("{error:#}"))
}
