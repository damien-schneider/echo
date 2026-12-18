import type { SourceName } from "@/features/history/feed/history-feed";
import type { HistoryEntry } from "@/features/history/feed/history-schemas";
import {
  useHistorySources,
  useHistorySourcesStore,
} from "@/features/history/feed/history-sources-store";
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

/** Newest dictation, read through History's store: one load and one listener for both surfaces. */
export const useLastDictation = () => {
  useHistorySources(DICTATIONS);
  return lastDictationOf(useHistorySourcesStore((state) => state.dictations));
};

/** Loads the dictations again after a failure. */
export const retryLastDictation = () =>
  useHistorySourcesStore.getState().retry(DICTATIONS);
