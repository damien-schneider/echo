import { z } from "zod";
import { isDisplayableProgress } from "@/features/overlay-controls/recording-overlay-state";

export const TranscriptionProgressSchema = z
  .string()
  .refine(isDisplayableProgress);

export const ModelDownloadTerminalSchema = z
  .string()
  .refine(isDisplayableProgress);

/// Rust's IslandNotice: a code the island words itself, so no sentence crosses the bridge as a key.
export const IslandNoticeSchema = z.object({
  code: z.enum([
    "file_transcription_running",
    "paste_not_permitted",
    "microphone_access_asked",
    "microphone_enabled",
    "microphone_off",
    "microphone_unavailable",
    "no_sound_detected",
    "no_speech",
    "no_speech_kept",
    "no_text_selected",
    "no_text_to_save",
    "previous_dictation_settling",
    "stopped_before_microphone",
    "transcription_model_downloading",
    "transcription_model_missing",
    "transcription_model_unknown",
  ]),
  model: z.string().optional(),
});

export type IslandNotice = z.infer<typeof IslandNoticeSchema>;
