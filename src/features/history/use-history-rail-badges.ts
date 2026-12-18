import { useEffect } from "react";
import {
  type FeedFilter,
  filterCount,
  type SourceLoads,
} from "@/features/history/feed/history-feed";
import { useHistorySourcesStore } from "@/features/history/feed/history-sources-store";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import {
  type FileTranscriptionItem,
  isFinishedJob,
  useFileTranscriptionStore,
} from "@/stores/file-transcription-store";

const FILTERS = [
  "all",
  "dictations",
  "typed",
  "captures",
] as const satisfies readonly FeedFilter[];

const countBadge = (count: number | null) => (count ? { count } : null);

// Empty and still-loading pages show no badge rather than a zero.
export const historyRailBadges = (
  sources: SourceLoads,
  jobs: readonly FileTranscriptionItem[]
) => [
  ...FILTERS.map((filter) => ({
    badge: countBadge(filterCount(filter, sources)),
    page: filter,
  })),
  {
    badge: countBadge(jobs.filter((job) => !isFinishedJob(job)).length),
    page: "files" as const,
  },
];

const publishRailBadges = () => {
  const { setRailBadge } = useNavigationStore.getState();
  const badges = historyRailBadges(
    useHistorySourcesStore.getState(),
    useFileTranscriptionStore.getState().items
  );
  for (const { badge, page } of badges) {
    setRailBadge("history", page, badge);
  }
};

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
