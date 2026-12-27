//! What an island line means, as a code: the island words it, Rust keeps a sentence for logs and errors.

#[derive(Clone, Debug, PartialEq, Eq, serde::Serialize)]
#[serde(tag = "code", rename_all = "snake_case")]
pub(crate) enum IslandNotice {
    FileTranscriptionRunning,
    PasteNotPermitted,
    MicrophoneAccessAsked,
    MicrophoneEnabled,
    MicrophoneOff,
    MicrophoneUnavailable,
    NoSoundDetected,
    NoSpeech,
    NoSpeechKept,
    /// Polish found nothing selected.
    NoTextSelected,
    /// Shift twice found nothing selected.
    NoTextToSave,
    PreviousDictationSettling,
    StoppedBeforeMicrophone,
    TranscriptionModelDownloading {
        model: String,
    },
    TranscriptionModelMissing {
        model: String,
    },
    TranscriptionModelUnknown {
        model: String,
    },
}

const SETTINGS_APP: &str = if cfg!(target_os = "windows") {
    "Windows Settings"
} else {
    "System Settings"
};

impl IslandNotice {
    /// Tool lines confirm and leave; every other notice is a warning.
    pub(crate) fn is_confirmation(&self) -> bool {
        matches!(self, IslandNotice::MicrophoneEnabled)
    }

    /// Plain sentence for logs, reading time and callers that return it as an error. No key names.
    pub(crate) fn message(&self) -> String {
        match self {
            IslandNotice::FileTranscriptionRunning => {
                "Echo is transcribing a file. Try again when it finishes.".to_string()
            }
            IslandNotice::PasteNotPermitted => {
                "Allow Echo in Accessibility settings to paste. Your text is on the clipboard."
                    .to_string()
            }
            IslandNotice::MicrophoneAccessAsked => {
                "Allow microphone access in the dialog. Echo needs it to dictate.".to_string()
            }
            IslandNotice::MicrophoneEnabled => {
                "Microphone enabled. Press the shortcut again.".to_string()
            }
            IslandNotice::MicrophoneOff => {
                format!("Microphone is off for Echo. Enable it in {SETTINGS_APP}.")
            }
            IslandNotice::MicrophoneUnavailable => {
                "Microphone unavailable. Check your input device.".to_string()
            }
            IslandNotice::NoSoundDetected => {
                "No sound detected. Check mic access or a hardware mute.".to_string()
            }
            IslandNotice::NoSpeech => "No speech detected. Nothing was heard.".to_string(),
            IslandNotice::NoSpeechKept => {
                "No speech detected. The audio is kept in History.".to_string()
            }
            IslandNotice::NoTextSelected | IslandNotice::NoTextToSave => {
                "No selected text was copied. Select text, then try again.".to_string()
            }
            IslandNotice::PreviousDictationSettling => {
                "Still finishing the previous dictation. Try again in a moment.".to_string()
            }
            IslandNotice::StoppedBeforeMicrophone => {
                "Stopped before the microphone was ready. Nothing was recorded.".to_string()
            }
            IslandNotice::TranscriptionModelDownloading { model } => {
                format!("Downloading the {model} model…")
            }
            IslandNotice::TranscriptionModelMissing { model } => {
                format!("Download the {model} model to dictate.")
            }
            IslandNotice::TranscriptionModelUnknown { model } => {
                format!(
                    "Echo doesn’t know the {model} model. Choose another in Dictate › Transcribe."
                )
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::IslandNotice;

    fn every_notice() -> Vec<IslandNotice> {
        let model = || "Medium".to_string();
        vec![
            IslandNotice::FileTranscriptionRunning,
            IslandNotice::PasteNotPermitted,
            IslandNotice::MicrophoneAccessAsked,
            IslandNotice::MicrophoneEnabled,
            IslandNotice::MicrophoneOff,
            IslandNotice::MicrophoneUnavailable,
            IslandNotice::NoSoundDetected,
            IslandNotice::NoSpeech,
            IslandNotice::NoSpeechKept,
            IslandNotice::NoTextSelected,
            IslandNotice::NoTextToSave,
            IslandNotice::PreviousDictationSettling,
            IslandNotice::StoppedBeforeMicrophone,
            IslandNotice::TranscriptionModelDownloading { model: model() },
            IslandNotice::TranscriptionModelMissing { model: model() },
            IslandNotice::TranscriptionModelUnknown { model: model() },
        ]
    }

    fn code_of(notice: &IslandNotice) -> String {
        let payload = serde_json::to_value(notice).expect("a notice serializes");
        payload["code"].as_str().expect("a code").to_string()
    }

    #[test]
    fn the_island_words_every_notice_rust_can_send() {
        let wording =
            include_str!("../../../src/features/overlay-notification/message/island-notice.ts");
        for notice in every_notice() {
            let code = code_of(&notice);
            assert!(
                wording.contains(&format!("  {code}: ")),
                "island-notice.ts has no wording for {code}"
            );
        }
    }

    #[test]
    fn a_model_notice_names_its_model_beside_the_code() {
        let payload = serde_json::to_value(IslandNotice::TranscriptionModelMissing {
            model: "Medium".to_string(),
        })
        .expect("a notice serializes");

        assert_eq!(
            payload,
            serde_json::json!({ "code": "transcription_model_missing", "model": "Medium" })
        );
    }

    #[test]
    fn rust_sentences_never_name_a_key_or_use_a_dash() {
        for notice in every_notice() {
            let message = notice.message();
            assert!(!message.contains(" — "), "{message}");
            assert!(!message.contains("Option"), "{message}");
            assert!(!message.contains("Alt+"), "{message}");
        }
    }

    #[test]
    fn only_the_granted_microphone_confirms() {
        let confirmations: Vec<String> = every_notice()
            .iter()
            .filter(|notice| notice.is_confirmation())
            .map(code_of)
            .collect();

        assert_eq!(confirmations, vec!["microphone_enabled".to_string()]);
    }
}
