import { type ReactNode, useEffect } from "react";
import { RevealFolderButton } from "@/components/ui/reveal-folder-button";
import { ClearTypedButton } from "@/features/history/clear-typed-button";
import {
  useHistorySources,
  useHistorySourcesStore,
} from "@/features/history/feed/history-sources-store";
import { FilesPage } from "@/features/history/files/files-page";
import { HistoryListPage } from "@/features/history/list/history-list-page";
import { usePlaybackStore } from "@/features/history/playback/playback-store";
import { HistoryErrorState } from "@/features/history/states/history-error-state";
import { useHistoryRailBadges } from "@/features/history/use-history-rail-badges";
import type { SubPageId } from "@/features/navigation/navigation";
import { useActivePage } from "@/features/navigation/navigation-store";
import { TabPage } from "@/features/shell/tab-page";

const HISTORY_PAGES: Record<SubPageId<"history">, () => ReactNode> = {
  all: () => <HistoryListPage filter="all" />,
  dictations: () => <HistoryListPage filter="dictations" />,
  typed: () => <HistoryListPage filter="typed" />,
  captures: () => <HistoryListPage filter="captures" />,
  files: () => <FilesPage />,
};

export function HistoryTab() {
  const page = useActivePage("history");
  useHistorySources();
  useHistoryRailBadges();
  useEffect(() => () => usePlaybackStore.getState().stop(), []);
  return (
    <TabPage
      actions={
        <>
          {page === "typed" ? <ClearTypedButton /> : null}
          <RevealFolderButton
            command="open_recordings_folder"
            iconOnly
            label="Open recordings folder"
            variant="surface"
          />
        </>
      }
      errorFallback={(detail, reset) => (
        <HistoryErrorState
          detail={detail}
          onRetry={() => {
            reset();
            useHistorySourcesStore.getState().retryAll();
          }}
        />
      )}
      tab="history"
    >
      {HISTORY_PAGES[page]()}
    </TabPage>
  );
}
