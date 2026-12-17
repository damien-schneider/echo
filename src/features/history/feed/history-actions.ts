import { invoke } from "@tauri-apps/api/core";
import { toast } from "sonner";
import type { z } from "zod";
import {
  HistoryEntriesSchema,
  type HistoryEntry,
  InputEntriesSchema,
  type InputEntry,
} from "@/features/history/feed/history-schemas";
import { rewriteTranscript } from "@/lib/llm/post-process";
import { type Capture, CapturesSchema } from "@/lib/types";
import { errorMessage } from "@/lib/utils";

export type EntriesLoad<T> =
  | { status: "loading" }
  | { message: string; status: "failed" }
  | { entries: T[]; status: "loaded" };

const TYPED_ENTRIES_LIMIT = 200;

const loadEntries = async <T>(
  command: string,
  schema: z.ZodType<T[]>,
  args?: Record<string, unknown>
): Promise<EntriesLoad<T>> => {
  try {
    const parsed = schema.safeParse(await invoke(command, args));
    return parsed.success
      ? { entries: parsed.data, status: "loaded" }
      : { message: `${command} returned unexpected data`, status: "failed" };
  } catch (error) {
    return {
      message: errorMessage(error, "Try again in a moment"),
      status: "failed",
    };
  }
};

export const loadHistory = (): Promise<EntriesLoad<HistoryEntry>> =>
  loadEntries("get_history_entries", HistoryEntriesSchema);

export const loadInputEntries = (): Promise<EntriesLoad<InputEntry>> =>
  loadEntries("get_input_entries", InputEntriesSchema, {
    limit: TYPED_ENTRIES_LIMIT,
  });

export const loadCaptures = (): Promise<EntriesLoad<Capture>> =>
  loadEntries("get_captures", CapturesSchema);

export const tellOnFailure = async (
  action: () => Promise<unknown>,
  fallback: string
): Promise<boolean> => {
  try {
    await action();
    return true;
  } catch (error) {
    toast.error(errorMessage(error, fallback));
    return false;
  }
};

export const toggleSaved = (id: number) =>
  tellOnFailure(
    () => invoke("toggle_history_entry_saved", { id }),
    "Couldn't update the star — try again"
  );

export const deleteHistoryEntry = (id: number) =>
  tellOnFailure(
    () => invoke("delete_history_entry", { id }),
    "Couldn't delete the entry — try again"
  );

export const retranscribeEntry = (id: number) =>
  tellOnFailure(
    () => invoke("retranscribe_history_entry", { id }),
    "Couldn't retranscribe the entry — try again"
  );

export const reprocessEntry = (id: number) =>
  tellOnFailure(async () => {
    const transcription = await invoke<string>(
      "get_history_entry_transcription",
      { id }
    );
    const result = await rewriteTranscript(transcription);
    await invoke("reprocess_history_entry", {
      id,
      postProcessedText: result.kind === "text" ? result.content : null,
      postProcessPrompt: result.promptName ?? null,
    });
  }, "Couldn't process the entry again — try again");

export const openRecordingsFolder = () =>
  tellOnFailure(
    () => invoke("open_recordings_folder"),
    "Couldn't open the recordings folder — try again"
  );

export const deleteInputEntry = (id: number) =>
  tellOnFailure(
    () => invoke("delete_input_entry", { id }),
    "Couldn't delete the entry — try again"
  );

export const clearInputEntries = () =>
  tellOnFailure(
    () => invoke("clear_all_input_entries"),
    "Couldn't clear the typed text — try again"
  );

export const deleteCapture = (id: number) =>
  tellOnFailure(
    () => invoke("delete_capture", { id }),
    "Couldn't delete the capture — try again"
  );

export const copyText = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    toast.error("Couldn't copy the text — try again");
    return false;
  }
};
