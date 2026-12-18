import { useEffect } from "react";
import {
  type FeedFilter,
  filterCount,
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
  const sources = useHistorySourcesStore.getState();
  for (const filter of FILTERS) {
    const count = filterCount(filter, sources);
    setRailBadge("history", filter, count ? { count } : null);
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
