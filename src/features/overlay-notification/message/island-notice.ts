import type { IslandNotice } from "@/features/overlay-controls/runtime/overlay-event-payloads";
import type { IslandMessage } from "@/features/overlay-notification/message/island-message";
import { SETTINGS_APPS } from "@/features/permissions/permission-copy";
import { useDictateShortcutName } from "@/features/shortcuts/use-dictate-keys";
import { usePolishShortcutName } from "@/features/shortcuts/use-shortcut-names";
import { useSystemAbilities } from "@/hooks/use-system-abilities";
import { getNormalizedOsPlatform } from "@/lib/os";
import { useFollowSettings } from "@/stores/settings-store";

export interface NoticeKeys {
  canReadSelections: boolean;
  dictate: string;
  polish: string;
}

type NoticeWording = (model: string, keys: NoticeKeys) => IslandMessage;

// keyed by Rust's IslandNotice codes; a Rust test fails when a code has no line here
const NOTICE_WORDING: Record<IslandNotice["code"], NoticeWording> = {
  file_transcription_running: () => ({
    glyph: "waveform",
    hint: "Try again when it finishes.",
    title: "Echo is transcribing a file",
  }),
  paste_not_permitted: () => ({
    glyph: "warning",
    hint: "Your text is on the clipboard.",
    title: "Allow Echo in Accessibility settings to paste",
  }),
  microphone_access_asked: () => ({
    glyph: "microphone",
    hint: "Echo needs it to dictate.",
    title: "Allow microphone access in the dialog",
  }),
  microphone_enabled: (_, keys) => ({
    glyph: "check",
    hint: `Press ${keys.dictate} again.`,
    title: "Microphone enabled",
  }),
  microphone_off: () => ({
    glyph: "warning",
    hint: `Enable it in ${SETTINGS_APPS[getNormalizedOsPlatform()]}.`,
    title: "Microphone is off for Echo",
  }),
  microphone_unavailable: () => ({
    glyph: "warning",
    hint: "Check your input device.",
    title: "Microphone unavailable",
  }),
  no_sound_detected: () => ({
    glyph: "warning",
    hint: "Check mic access or a hardware mute.",
    title: "No sound detected",
  }),
  no_speech: () => ({
    glyph: "info",
    hint: "Nothing was heard.",
    title: "No speech detected",
  }),
  no_speech_kept: () => ({
    glyph: "info",
    hint: "The audio is kept in History.",
    title: "No speech detected",
  }),
  no_text_selected: (_, { canReadSelections, polish }) => ({
    glyph: null,
    hint: `${canReadSelections ? "Select" : "Copy"} text, then press ${polish} again.`,
    title: canReadSelections
      ? "No selected text was copied"
      : "No text on the clipboard",
  }),
  no_text_to_save: () => ({
    glyph: null,
    hint: "Select text, then tap Shift twice.",
    title: "No selected text was copied",
  }),
  previous_dictation_settling: () => ({
    glyph: "waveform",
    hint: "Try again in a moment.",
    title: "Still finishing the previous dictation",
  }),
  stopped_before_microphone: () => ({
    glyph: "info",
    hint: "Nothing was recorded.",
    title: "Stopped before the microphone was ready",
  }),
  transcription_model_downloading: (model, keys) => ({
    glyph: "download",
    hint: `Press ${keys.dictate} again once it finishes.`,
    title: `Downloading the ${model} model…`,
  }),
  transcription_model_missing: (model) => ({
    glyph: "download",
    hint: "Dictation needs a speech model.",
    title: `Download the ${model} model`,
  }),
  transcription_model_unknown: (model) => ({
    glyph: "warning",
    hint: "Choose another in Dictate › Transcribe.",
    title: `Echo doesn’t know the ${model} model`,
  }),
};

// A notice without its model still reads as a sentence.
const UNNAMED_MODEL = "speech";

export const noticeMessage = (
  notice: IslandNotice,
  keys: NoticeKeys
): IslandMessage =>
  NOTICE_WORDING[notice.code](notice.model ?? UNNAMED_MODEL, keys);

// The island window loads settings only to name the keys the user set.
export const useNoticeKeys = (): NoticeKeys => {
  useFollowSettings();
  return {
    canReadSelections: useSystemAbilities().canReadSelections,
    dictate: useDictateShortcutName(),
    polish: usePolishShortcutName(),
  };
};
