import type { SourceName } from "@/features/history/feed/history-feed";
import type { HistoryEntry } from "@/features/history/feed/history-schemas";
import {
  useHistorySources,
  useHistorySourcesStore,
} from "@/features/history/feed/history-sources-store";
import {
  type RecordingInfo,
  useRecordingInfo,
} from "@/features/playback/recordings";
import { type Load, loaded } from "@/lib/async/load-state";

const DICTATIONS: readonly SourceName[] = ["dictations"];

/** The newest of the loaded dictations; ready with null when there is none. */
export const lastDictationOf = (
  load: Load<HistoryEntry[]>
): Load<HistoryEntry | null> => {
  if (load.status !== "ready") {
    return load;
  }
  return loaded(
    load.data.reduce<HistoryEntry | null>(
      (latest, entry) =>
        latest === null || entry.timestamp > latest.timestamp ? entry : latest,
      null
    )
  );
};

/** Read through History's store: one load and one listener for both surfaces. */
export const useLastDictation = () => {
  useHistorySources(DICTATIONS);
  return lastDictationOf(useHistorySourcesStore((state) => state.dictations));
};

export const retryLastDictation = () =>
  useHistorySourcesStore.getState().retry(DICTATIONS);

export type LastRecording =
  | { detail?: string; status: "error" }
  | { status: "missing" | "none" | "pending" }
  | { duration: number; entryId: number; src: string; status: "ready" };

/** What the strip plays: pending covers both the dictation and its recording being read. */
export const lastRecordingOf = (
  dictation: Load<HistoryEntry | null>,
  info: RecordingInfo | undefined
): LastRecording => {
  if (dictation.status !== "ready") {
    return dictation.status === "loading" ? { status: "pending" } : dictation;
  }
  if (dictation.data === null) {
    return { status: "none" };
  }
  if (info === undefined || info.status === "missing") {
    return { status: info === undefined ? "pending" : "missing" };
  }
  return { ...info, entryId: dictation.data.id };
};

export const useLastRecording = () => {
  const dictation = useLastDictation();
  const fileName =
    dictation.status === "ready" ? (dictation.data?.file_name ?? null) : null;
  return lastRecordingOf(dictation, useRecordingInfo(fileName));
};
