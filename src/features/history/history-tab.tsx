import { Button } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { type ReactNode, useEffect } from "react";
import { DotIcon } from "@/components/ui/dot-icon";
import { ClearTypedButton } from "@/features/history/clear-typed-button";
import { openRecordingsFolder } from "@/features/history/feed/history-actions";
import {
  useHistorySources,
  useHistorySourcesStore,
} from "@/features/history/feed/history-sources-store";
import { FilesPage } from "@/features/history/files/files-page";
import { HistoryListPage } from "@/features/history/list/history-list-page";
import { PageErrorBoundary } from "@/features/history/page-error-boundary";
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

function OpenRecordingsButton() {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              aria-label="Open recordings folder"
              iconOnly
              onClick={() => openRecordingsFolder()}
              variant="surface"
            />
          }
        >
          <DotIcon name="folder" />
        </TooltipTrigger>
        <TooltipContent>Open recordings folder</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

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
          <OpenRecordingsButton />
        </>
      }
      tab="history"
    >
      <PageErrorBoundary
        fallback={(detail, reset) => (
          <HistoryErrorState
            detail={detail}
            onRetry={() => {
              reset();
              useHistorySourcesStore.getState().retryAll();
            }}
          />
        )}
        resetKey={page}
      >
        {HISTORY_PAGES[page]()}
      </PageErrorBoundary>
    </TabPage>
  );
}
