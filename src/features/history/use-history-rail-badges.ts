import { useEffect } from "react";
import {
  combineSources,
  type FeedFilter,
  feedCounts,
  SOURCE_NAMES,
} from "@/features/history/feed/history-feed";
import { useHistorySourcesStore } from "@/features/history/feed/history-sources-store";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import {
  isFinishedJob,
  useFileTranscriptionStore,
} from "@/stores/file-transcription-store";

const FILTERS = [
  "all",
  "dictations",
  "typed",
  "captures",
] as const satisfies readonly FeedFilter[];

const publishRailBadges = () => {
  const { setRailBadge } = useNavigationStore.getState();
  const view = combineSources(useHistorySourcesStore.getState(), SOURCE_NAMES);
  const counts = view.status === "loaded" ? feedCounts(view.sources) : null;
  for (const filter of FILTERS) {
    setRailBadge(
      "history",
      filter,
      counts?.[filter] ? { count: counts[filter] } : null
    );
  }
  const runningFiles = useFileTranscriptionStore
    .getState()
    .items.filter((item) => !isFinishedJob(item)).length;
  setRailBadge(
    "history",
    "files",
    runningFiles > 0 ? { count: runningFiles } : null
  );
};

/** Rail counts: entries per filter once loaded, files still being transcribed. */
export const useHistoryRailBadges = () => {
  useEffect(() => {
    publishRailBadges();
    const unsubscribers = [
      useHistorySourcesStore.subscribe(publishRailBadges),
      useFileTranscriptionStore.subscribe(publishRailBadges),
    ];
    return () => {
      for (const unsubscribe of unsubscribers) {
        unsubscribe();
      }
    };
  }, []);
};
