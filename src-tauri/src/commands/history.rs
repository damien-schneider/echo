use crate::managers::history::{HistoryEntry, HistoryManager};
use crate::managers::transcription::{transcription_timeout, TranscriptionManager};
use std::sync::Arc;
use tauri::{AppHandle, State};

fn missing_entry(id: i64) -> String {
    log::warn!("History entry {id} not found");
    "This entry no longer exists.".to_string()
}

fn unsaved_text(error: anyhow::Error) -> String {
    log::error!("Failed to update history entry: {error:#}");
    "Couldn’t save the new text.".to_string()
}

#[tauri::command]
pub async fn get_history_entries(
    _app: AppHandle,
    history_manager: State<'_, Arc<HistoryManager>>,
) -> Result<Vec<HistoryEntry>, String> {
    history_manager
        .get_history_entries()
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn toggle_history_entry_saved(
    _app: AppHandle,
    history_manager: State<'_, Arc<HistoryManager>>,
    id: i64,
) -> Result<(), String> {
    history_manager
        .toggle_saved_status(id)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn get_audio_file_path(
    _app: AppHandle,
    history_manager: State<'_, Arc<HistoryManager>>,
    file_name: String,
) -> Result<String, String> {
    let path = history_manager.get_audio_file_path(&file_name);
    path.to_str()
        .ok_or_else(|| "Invalid file path".to_string())
        .map(|s| s.to_string())
}

#[tauri::command]
pub async fn delete_history_entry(
    _app: AppHandle,
    history_manager: State<'_, Arc<HistoryManager>>,
    id: i64,
) -> Result<(), String> {
    history_manager
        .delete_entry(id)
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn retranscribe_history_entry(
    _app: AppHandle,
    history_manager: State<'_, Arc<HistoryManager>>,
    transcription_manager: State<'_, Arc<TranscriptionManager>>,
    id: i64,
) -> Result<String, String> {
    let entry = history_manager
        .get_entry_by_id(id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| missing_entry(id))?;

    let audio_samples = history_manager
        .load_audio_for_entry(&entry.file_name)
        .map_err(|e| {
            log::error!("Failed to load audio for history entry {id}: {e:#}");
            "Couldn’t find the recording for this entry.".to_string()
        })?;

    transcription_manager.initiate_model_load();

    let timeout = transcription_timeout(audio_samples.len());
    let new_transcription = transcription_manager
        .transcribe_with_timeout(audio_samples, timeout)
        .map_err(|e| {
            log::error!("Retranscribing history entry {id} failed: {e}");
            e.user_message().to_string()
        })?;

    history_manager
        .retranscribe_entry(id, new_transcription.clone())
        .await
        .map_err(unsaved_text)?;

    Ok(new_transcription)
}

#[tauri::command]
pub async fn count_history_entries_beyond_limit(
    history_manager: State<'_, Arc<HistoryManager>>,
    limit: usize,
) -> Result<usize, String> {
    history_manager.entries_beyond_limit(limit).map_err(|e| {
        log::error!("Couldn't count history entries beyond {limit}: {e:#}");
        "Couldn’t count the entries to delete.".to_string()
    })
}

#[tauri::command]
pub async fn update_history_limit(
    app: AppHandle,
    history_manager: State<'_, Arc<HistoryManager>>,
    limit: usize,
) -> Result<(), String> {
    let mut previous = limit;
    crate::settings::update_settings(&app, |s| {
        previous = std::mem::replace(&mut s.history_limit, limit);
    });

    history_manager.cleanup_old_entries().map_err(|e| {
        crate::settings::update_settings(&app, |s| s.history_limit = previous);
        log::error!("Couldn't trim history to {limit} entries: {e:#}");
        "Couldn’t delete the oldest entries.".to_string()
    })
}

#[tauri::command]
pub async fn update_recording_retention_period(
    app: AppHandle,
    history_manager: State<'_, Arc<HistoryManager>>,
    period: String,
) -> Result<(), String> {
    use crate::settings::RecordingRetentionPeriod;

    let retention_period = match period.as_str() {
        "never" => RecordingRetentionPeriod::Never,
        "preserve_limit" => RecordingRetentionPeriod::PreserveLimit,
        "days3" => RecordingRetentionPeriod::Days3,
        "weeks2" => RecordingRetentionPeriod::Weeks2,
        "months3" => RecordingRetentionPeriod::Months3,
        _ => return Err(format!("Invalid retention period: {}", period)),
    };

    let mut previous = retention_period;
    crate::settings::update_settings(&app, |s| {
        previous = std::mem::replace(&mut s.recording_retention_period, retention_period);
    });

    history_manager.cleanup_old_entries().map_err(|e| {
        crate::settings::update_settings(&app, |s| s.recording_retention_period = previous);
        e.to_string()
    })
}

#[tauri::command]
pub async fn reprocess_history_entry(
    history_manager: State<'_, Arc<HistoryManager>>,
    id: i64,
    post_processed_text: Option<String>,
    post_process_prompt: Option<String>,
) -> Result<String, String> {
    let entry = history_manager
        .get_entry_by_id(id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| missing_entry(id))?;

    let final_text = post_processed_text
        .clone()
        .unwrap_or_else(|| entry.transcription_text.clone());

    history_manager
        .update_post_processed_text(id, post_processed_text, post_process_prompt)
        .await
        .map_err(unsaved_text)?;

    Ok(final_text)
}

#[tauri::command]
pub async fn get_history_entry_transcription(
    history_manager: State<'_, Arc<HistoryManager>>,
    id: i64,
) -> Result<String, String> {
    let entry = history_manager
        .get_entry_by_id(id)
        .await
        .map_err(|e| e.to_string())?
        .ok_or_else(|| missing_entry(id))?;

    Ok(entry.transcription_text)
}
