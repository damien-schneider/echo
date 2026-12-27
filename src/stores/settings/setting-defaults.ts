import type { Settings } from "@/lib/types";

/** What each setting is until the user changes it; the views read these through useSettingOrDefault. */
const DEFAULTS = {
  always_on_microphone: false,
  audio_feedback: true,
  audio_feedback_volume: 1.0,
  autostart_enabled: false,
  clamshell_microphone: "Default",
  cleanup_dictionary: [],
  cleanup_enabled: false,
  clipboard_handling: "dont_modify",
  custom_words: [],
  debug_logging_enabled: false,
  debug_mode: false,
  disabled_tool_packs: [],
  double_shift_capture_enabled: true,
  history_limit: 5,
  input_tracking_enabled: false,
  input_tracking_excluded_apps: [],
  log_level: 3,
  meeting_auto_summary: false,
  meeting_system_audio_enabled: false,
  mute_while_recording: false,
  overlay_dock_edge: "right",
  overlay_dock_offset: 0.5,
  overlay_position: "edge",
  own_tool_packs: [],
  paste_method: "ctrl_v",
  push_to_talk: false,
  recording_retention_period: "preserve_limit",
  selected_language: "auto",
  selected_microphone: "Default",
  selected_output_device: "Default",
  sound_theme: "marimba",
  start_hidden: false,
  translate_to_english: false,
  tts_enabled: false,
  voice_commands: true,
  word_correction_threshold: 0.18,
} satisfies Partial<Settings>;

export type SettingDefaults = Pick<Settings, keyof typeof DEFAULTS>;

export const SETTING_DEFAULTS: SettingDefaults = DEFAULTS;
