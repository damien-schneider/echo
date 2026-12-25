use transcribe_cpp::Error as EngineError;

use crate::copy::THIS_DEVICE;

#[derive(Debug, Clone, PartialEq, Eq)]
pub(super) enum LoadFailureCause {
    FileMissing,
    FileUnreadable,
    OutOfMemory,
    Backend(String),
    Other(String),
}

pub(super) fn load_failure_cause(
    error: &anyhow::Error,
    file_is_installed: bool,
) -> LoadFailureCause {
    if !file_is_installed {
        return LoadFailureCause::FileMissing;
    }
    match error.downcast_ref::<EngineError>() {
        Some(EngineError::ModelFileNotFound(_)) => LoadFailureCause::FileMissing,
        Some(EngineError::ModelLoad(_)) => LoadFailureCause::FileUnreadable,
        Some(EngineError::OutOfMemory(_)) => LoadFailureCause::OutOfMemory,
        Some(EngineError::Backend(detail)) => LoadFailureCause::Backend(detail.clone()),
        Some(engine_error) => LoadFailureCause::Other(engine_error.to_string()),
        None => LoadFailureCause::Other(format!("{error:#}")),
    }
}

pub(super) fn load_failure_message(model_name: &str, cause: &LoadFailureCause) -> String {
    match cause {
        LoadFailureCause::FileMissing => format!(
            "The {model_name} transcription model is missing from {THIS_DEVICE}. Download it again in Dictate › Transcribe."
        ),
        LoadFailureCause::FileUnreadable => format!(
            "The {model_name} transcription model is damaged. Remove it in General › Storage, then download it again in Dictate › Transcribe."
        ),
        LoadFailureCause::OutOfMemory => format!(
            "Not enough free memory to load the {model_name} transcription model. Close other apps, or choose a smaller model in Dictate › Transcribe."
        ),
        LoadFailureCause::Backend(_) => format!(
            "The {model_name} transcription model couldn’t start on {THIS_DEVICE}’s graphics. Restart Echo, then try again."
        ),
        LoadFailureCause::Other(_) => format!(
            "Couldn’t load the {model_name} transcription model. Restart Echo. If it keeps failing, remove it in General › Storage and download it again."
        ),
    }
}

#[cfg(test)]
mod tests {
    use super::{load_failure_cause, load_failure_message, LoadFailureCause};
    use crate::copy::THIS_DEVICE;
    use anyhow::Context;
    use transcribe_cpp::Error as EngineError;

    fn engine_failure(error: EngineError) -> anyhow::Error {
        Err::<(), _>(error)
            .context("load Whisper model /models/ggml-medium-q5_0.bin")
            .unwrap_err()
    }

    fn message_for(error: &anyhow::Error, file_is_installed: bool) -> String {
        load_failure_message("Medium", &load_failure_cause(error, file_is_installed))
    }

    #[test]
    fn a_model_whose_file_is_gone_asks_for_a_new_download() {
        let error = anyhow::anyhow!("Complete model file not found: medium");

        assert_eq!(
            message_for(&error, false),
            format!("The Medium transcription model is missing from {THIS_DEVICE}. Download it again in Dictate › Transcribe.")
        );
    }

    #[test]
    fn a_file_the_engine_cannot_find_asks_for_a_new_download() {
        let error = engine_failure(EngineError::ModelFileNotFound("no such file".to_string()));

        assert_eq!(
            load_failure_cause(&error, true),
            LoadFailureCause::FileMissing
        );
    }

    #[test]
    fn a_corrupt_model_file_asks_to_delete_and_download_it_again() {
        let error = engine_failure(EngineError::ModelLoad("invalid GGUF magic".to_string()));

        assert_eq!(
            message_for(&error, true),
            "The Medium transcription model is damaged. Remove it in General › Storage, then download it again in Dictate › Transcribe."
        );
    }

    #[test]
    fn running_out_of_memory_suggests_freeing_memory_or_a_smaller_model() {
        let error = engine_failure(EngineError::OutOfMemory("metal buffer".to_string()));

        assert_eq!(
            message_for(&error, true),
            "Not enough free memory to load the Medium transcription model. Close other apps, or choose a smaller model in Dictate › Transcribe."
        );
    }

    #[test]
    fn a_backend_failure_keeps_the_backend_words_out_of_the_message() {
        let error = engine_failure(EngineError::Backend("Metal device unavailable".to_string()));

        assert_eq!(
            message_for(&error, true),
            format!("The Medium transcription model couldn’t start on {THIS_DEVICE}’s graphics. Restart Echo, then try again.")
        );
    }

    #[test]
    fn an_unexpected_engine_failure_keeps_its_detail_for_the_log_only() {
        let error = engine_failure(EngineError::VersionMismatch(
            "library 0.4.2, headers 0.4.1".to_string(),
        ));

        assert_eq!(
            message_for(&error, true),
            "Couldn’t load the Medium transcription model. Restart Echo. If it keeps failing, remove it in General › Storage and download it again."
        );
        assert!(matches!(
            load_failure_cause(&error, true),
            LoadFailureCause::Other(detail) if detail.contains("library 0.4.2")
        ));
    }

    #[test]
    fn a_failure_outside_the_engine_keeps_its_whole_cause() {
        let error = anyhow::anyhow!("permission denied").context("open model file");

        assert_eq!(
            load_failure_cause(&error, true),
            LoadFailureCause::Other("open model file: permission denied".to_string())
        );
    }
}
