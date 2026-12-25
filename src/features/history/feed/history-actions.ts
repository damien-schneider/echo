import { invoke } from "@tauri-apps/api/core";
import { z } from "zod";
import {
  HistoryEntriesSchema,
  type HistoryEntry,
  InputEntriesSchema,
  type InputEntry,
} from "@/features/history/feed/history-schemas";
import { type Load, readCommand, settle } from "@/lib/async/load-state";
import { tellOnFailure } from "@/lib/async/report-failure";
import { rewriteTranscript } from "@/lib/llm/post-process";
import { type Capture, CapturesSchema } from "@/lib/types";

const TYPED_ENTRIES_LIMIT = 200;

const loadEntries = <T>(
  command: string,
  schema: z.ZodType<T[]>,
  args?: Record<string, unknown>
): Promise<Load<T[]>> => settle(() => readCommand(command, schema, args));

export const loadHistory = () =>
  loadEntries<HistoryEntry>("get_history_entries", HistoryEntriesSchema);

export const loadInputEntries = () =>
  loadEntries<InputEntry>("get_input_entries", InputEntriesSchema, {
    limit: TYPED_ENTRIES_LIMIT,
  });

export const loadCaptures = () =>
  loadEntries<Capture>("get_captures", CapturesSchema);

export const toggleSaved = (id: number) =>
  tellOnFailure(
    () => invoke("toggle_history_entry_saved", { id }),
    "update the star"
  );

export const deleteHistoryEntry = (id: number) =>
  tellOnFailure(
    () => invoke("delete_history_entry", { id }),
    "delete the entry"
  );

export const retranscribeEntry = (id: number) =>
  tellOnFailure(
    () => invoke("retranscribe_history_entry", { id }),
    "retranscribe the entry"
  );

const TranscriptionSchema = z.string();

export const reprocessEntry = (id: number) =>
  tellOnFailure(async () => {
    const transcription = TranscriptionSchema.parse(
      await invoke<unknown>("get_history_entry_transcription", { id })
    );
    const result = await rewriteTranscript(transcription);
    await invoke("reprocess_history_entry", {
      id,
      postProcessedText: result.kind === "text" ? result.content : null,
      postProcessPrompt: result.promptName ?? null,
    });
  }, "process the entry again");

export const deleteInputEntry = (id: number) =>
  tellOnFailure(() => invoke("delete_input_entry", { id }), "delete the entry");

export const clearInputEntries = () =>
  tellOnFailure(
    () => invoke("clear_all_input_entries"),
    "clear the typed text"
  );

export const deleteCapture = (id: number) =>
  tellOnFailure(() => invoke("delete_capture", { id }), "delete the capture");
