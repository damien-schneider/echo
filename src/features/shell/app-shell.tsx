import { ScrollArea } from "@ctrl-ui/react/ui/scroll-area";
import { type ComponentType, useEffect, useRef } from "react";
import { DictateTab } from "@/features/dictate/dictate-tab";
import { GeneralTab } from "@/features/general/general-tab";
import { HistoryTab } from "@/features/history/history-tab";
import { MeetingsTab } from "@/features/meetings/meetings-tab";
import type { TabId } from "@/features/navigation/navigation";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { PermissionBanners } from "@/features/permissions/permission-banners";
import { RailColumn } from "@/features/rail/rail-column";
import { SelectionTab } from "@/features/selection/selection-tab";
import { TitleBar } from "@/features/shell/title-bar";

const TAB_PAGES: Record<TabId, ComponentType> = {
  dictate: DictateTab,
  general: GeneralTab,
  history: HistoryTab,
  meetings: MeetingsTab,
  selection: SelectionTab,
};

// Pages fade out under the title bar; rows scrolled into view stop below it.
const UNDER_TITLE_BAR =
  "scroll-pt-13 mask-t-from-[calc(100%-52px)] mask-t-to-[calc(100%-32px)]";

/** Opening a page starts it at its top, wherever the last one was scrolled. */
const useViewportStartingAtTop = () => {
  const viewportRef = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      useNavigationStore.subscribe((state, previous) => {
        if (state.tab !== previous.tab || state.pages !== previous.pages) {
          viewportRef.current?.scrollTo({ behavior: "instant", top: 0 });
        }
      }),
    []
  );
  return viewportRef;
};

/** Main window: title bar with the island tabs, rail on the left, active tab on the right. */
export function AppShell() {
  const tab = useNavigationStore((state) => state.tab);
  const ActiveTab = TAB_PAGES[tab];
  const viewportRef = useViewportStartingAtTop();
  return (
    <>
      <TitleBar />
      <div className="absolute inset-0">
        <ScrollArea
          className="h-full"
          mask={false}
          viewportClassName={UNDER_TITLE_BAR}
          viewportRef={viewportRef}
        >
          <div className="flex gap-8 px-5 pt-13 pb-10">
            <RailColumn />
            <main className="flex min-w-0 flex-1 flex-col gap-4">
              <PermissionBanners />
              <ActiveTab />
            </main>
          </div>
        </ScrollArea>
      </div>
    </>
  );
}
