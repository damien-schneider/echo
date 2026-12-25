import { catalogEntry, QWEN } from "@e2e/harness/polish-models";

// What each command answers unless a spec overrides it: a ready, granted, empty Echo.
export const INVOKE_DEFAULTS = {
  check_custom_sounds: { start: false, stop: false },
  // empty libraries, so a page that lists them reads as empty, not failed
  get_captures: [],
  get_history_entries: [],
  get_input_entries: [],
  list_meetings: [],
  // the backend always lists its three built-in levels
  list_prompts: [
    {
      id: "correct",
      instruction: "Fix only errors.",
      locked: true,
      name: "Correct",
    },
    {
      id: "natural",
      instruction: "Fix spelling and grammar.",
      locked: true,
      name: "Natural",
    },
    {
      id: "clear",
      instruction: "Restructure what reads badly.",
      locked: true,
      name: "Clear",
    },
  ],
  get_app_dir_path: "/Users/lea/Library/Application Support/com.echo",
  get_log_dir_path: "/Users/lea/Library/Logs/com.echo",
  get_available_microphones: [
    { index: "default", is_default: true, name: "Default" },
  ],
  get_available_output_devices: [
    { index: "default", is_default: true, name: "Default" },
  ],
  get_clamshell_microphone: "Default",
  get_diarization_status: {
    download_size_mb: 470,
    downloaded: true,
    downloading: false,
    partial_download_mb: null,
  },
  get_held_transcript: "Ok, let's rerun alors.",
  get_microphone_mode: false,
  // a granted microphone and a downloaded model: specs that test the gaps override these
  get_microphone_permission_status: "authorized",
  get_meeting_model_status: {
    download_size_mb: 2831,
    downloaded: false,
    downloading: false,
    partial_download_mb: null,
    supported: true,
  },
  get_polish_models: {
    models: [
      catalogEntry(QWEN, {
        description: "Fast, for everyday clean-up.",
        is_active: true,
      }),
    ],
    selecting_model_id: null,
  },
  get_selected_microphone: "Default",
  get_selected_output_device: "Default",
  get_transcription_profiles: [
    {
      description: "Whisper Small. Fastest, for computers with less memory.",
      download_size_mb: 190,
      is_active: false,
      is_downloaded: false,
      is_downloading: false,
      is_recommended: false,
      label: "Small",
      memory_mb: 469,
      partial_download_mb: null,
      size: "small",
    },
    {
      description:
        "Whisper Large v3 Turbo. The best balance of accuracy and speed.",
      download_size_mb: 574,
      is_active: true,
      is_downloaded: true,
      is_downloading: false,
      is_recommended: true,
      label: "Medium",
      memory_mb: 857,
      partial_download_mb: null,
      size: "medium",
    },
    {
      description: "Whisper Large v3. Most accurate, for powerful computers.",
      download_size_mb: 1080,
      is_active: false,
      is_downloaded: false,
      is_downloading: false,
      is_recommended: false,
      label: "Large",
      memory_mb: 1651,
      partial_download_mb: null,
      size: "large",
    },
  ],
  get_update_status: {
    error: null,
    phase: "idle",
    progress: null,
    version: null,
  },
  has_any_models_available: true,
};
