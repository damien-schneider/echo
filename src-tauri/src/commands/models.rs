use crate::features::polish::manager::{language_model_message, PolishManager};
use crate::managers::meeting::MeetingManager;
use crate::managers::model::{
    transcription_profile_id, EngineType, ModelManager, TranscriptionProfileStatus,
};
use crate::managers::transcription::TranscriptionManager;
use crate::overlay::show_warning_overlay;
use crate::settings::{self, TranscriptionModelSize};
use std::sync::Arc;
use tauri::{AppHandle, State};

#[tauri::command]
pub async fn get_transcription_profiles(
    model_manager: State<'_, Arc<ModelManager>>,
) -> Result<Vec<TranscriptionProfileStatus>, String> {
    Ok(model_manager.get_transcription_profile_statuses())
}

/// Offered from the notch when a dictation is blocked, so no settings page is needed first.
#[tauri::command]
pub async fn download_configured_transcription_model(
    app_handle: AppHandle,
    model_manager: State<'_, Arc<ModelManager>>,
    transcription_manager: State<'_, Arc<TranscriptionManager>>,
) -> Result<(), String> {
    let size = settings::get_settings(&app_handle).transcription_model_size;
    select_transcription_model_size(
        app_handle.clone(),
        model_manager,
        transcription_manager,
        size,
    )
    .await
    .inspect_err(|reason| {
        show_warning_overlay(
            &app_handle,
            &format!("Transcription model setup failed: {reason}"),
        );
    })
}

#[tauri::command]
pub async fn select_transcription_model_size(
    app_handle: AppHandle,
    model_manager: State<'_, Arc<ModelManager>>,
    transcription_manager: State<'_, Arc<TranscriptionManager>>,
    size: TranscriptionModelSize,
) -> Result<(), String> {
    let model_id = transcription_profile_id(size);
    let model = model_manager
        .get_model_info(model_id)
        .ok_or_else(|| format!("Transcription profile not found: {model_id}"))?;

    if !model.is_downloaded {
        model_manager
            .download_model(model_id)
            .await
            .map_err(|error| error.to_string())?;
    }

    let previous_size = settings::get_settings(&app_handle).transcription_model_size;
    settings::update_settings(&app_handle, |current| {
        current.transcription_model_size = size;
    });
    if let Err(error) = transcription_manager.load_model(model_id) {
        settings::update_settings(&app_handle, |current| {
            current.transcription_model_size = previous_size;
        });
        return Err(error.to_string());
    }

    Ok(())
}

/// Storage resumes a download without changing which model dictation uses.
#[tauri::command]
pub async fn download_transcription_profile(
    model_manager: State<'_, Arc<ModelManager>>,
    size: TranscriptionModelSize,
) -> Result<(), String> {
    let model_id = transcription_profile_id(size);
    model_manager
        .download_model(model_id)
        .await
        .map_err(|error| {
            log::error!("Couldn't download the {model_id} model: {error:#}");
            crate::copy::DOWNLOAD_FAILED.to_string()
        })
}

/// Storage resumes a download without changing the model Polish uses.
#[tauri::command]
pub(crate) async fn download_language_model(
    polish_manager: State<'_, Arc<PolishManager>>,
    model_id: String,
) -> Result<(), String> {
    polish_manager
        .download_only(&model_id)
        .await
        .map_err(|error| language_model_message(&error))
}

/// A running meeting needs every model at its end.
#[tauri::command]
pub(crate) async fn delete_model(
    model_manager: State<'_, Arc<ModelManager>>,
    transcription_manager: State<'_, Arc<TranscriptionManager>>,
    polish_manager: State<'_, Arc<PolishManager>>,
    meeting_manager: State<'_, Arc<MeetingManager>>,
    model_id: String,
) -> Result<(), String> {
    if meeting_manager.get_active_meeting().is_some() {
        return Err("Stop the meeting before removing a model.".to_string());
    }
    if model_manager
        .get_model_info(&model_id)
        .is_some_and(|model| model.engine_type == EngineType::Polish)
    {
        return polish_manager
            .delete_model(&model_id)
            .await
            .map_err(|error| removal_message(&error));
    }
    transcription_manager
        .delete_model(&model_id)
        .map_err(|error| removal_message(&error))
}

/// Refusals are written for people; anything else stays in the log.
fn removal_message(error: &anyhow::Error) -> String {
    if let Some(refusal) = error.downcast_ref::<&str>() {
        return (*refusal).to_string();
    }
    log::error!("Couldn't remove a model: {error:#}");
    "Couldn’t remove this model. Try again.".to_string()
}

#[tauri::command]
pub async fn reveal_model_file(
    model_manager: State<'_, Arc<ModelManager>>,
    model_id: String,
) -> Result<(), String> {
    let path = model_manager
        .on_disk_path(&model_id)
        .map_err(|error| error.to_string())?;
    tauri_plugin_opener::reveal_item_in_dir(path).map_err(|error| error.to_string())
}

#[tauri::command]
pub async fn get_legacy_model_files_mb(
    model_manager: State<'_, Arc<ModelManager>>,
) -> Result<Option<u64>, String> {
    Ok(model_manager.legacy_model_files_mb())
}

#[tauri::command]
pub async fn reveal_legacy_model_files(
    model_manager: State<'_, Arc<ModelManager>>,
) -> Result<(), String> {
    tauri_plugin_opener::reveal_items_in_dir(model_manager.legacy_model_files())
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub async fn delete_legacy_model_files(
    model_manager: State<'_, Arc<ModelManager>>,
) -> Result<(), String> {
    model_manager
        .delete_legacy_model_files()
        .map_err(|error| error.to_string())
}

#[tauri::command]
pub async fn get_transcription_model_status(
    transcription_manager: State<'_, Arc<TranscriptionManager>>,
) -> Result<Option<String>, String> {
    Ok(transcription_manager.get_current_model())
}

/// Onboarding ends on the active profile: any other downloaded size still blocks every dictation.
#[tauri::command]
pub async fn has_any_models_available(
    model_manager: State<'_, Arc<ModelManager>>,
) -> Result<bool, String> {
    Ok(active_profile_is_downloaded(
        &model_manager.get_transcription_profile_statuses(),
    ))
}

fn active_profile_is_downloaded(profiles: &[TranscriptionProfileStatus]) -> bool {
    profiles
        .iter()
        .any(|profile| profile.is_active && profile.is_downloaded)
}

#[cfg(test)]
mod tests {
    use super::active_profile_is_downloaded;
    use crate::managers::model::{
        transcription_profile_statuses, ProfileArtifact, TranscriptionProfileStatus,
    };
    use crate::settings::TranscriptionModelSize;

    fn profiles_with_only_downloaded(downloaded_id: &str) -> Vec<TranscriptionProfileStatus> {
        transcription_profile_statuses(TranscriptionModelSize::Medium, |id| ProfileArtifact {
            is_downloaded: id == downloaded_id,
            ..ProfileArtifact::default()
        })
    }

    #[test]
    fn onboarding_is_not_skipped_when_only_an_inactive_profile_is_downloaded() {
        assert!(!active_profile_is_downloaded(
            &profiles_with_only_downloaded("small")
        ));
    }

    #[test]
    fn onboarding_is_skipped_once_the_active_profile_is_downloaded() {
        assert!(active_profile_is_downloaded(
            &profiles_with_only_downloaded("medium")
        ));
    }
}
