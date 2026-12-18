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
import { notchTabId, TAB_PANEL_ID } from "@/features/shell/notch-tabs";
import { TitleBar } from "@/features/shell/title-bar";
import { useHasChanged } from "@/hooks/use-has-changed";
import { cn } from "@/lib/utils";

const TAB_PAGES: Record<TabId, ComponentType> = {
  dictate: DictateTab,
  general: GeneralTab,
  history: HistoryTab,
  meetings: MeetingsTab,
  selection: SelectionTab,
};

const isNewPage = (
  state: ReturnType<typeof useNavigationStore.getState>,
  previous: ReturnType<typeof useNavigationStore.getState>
) =>
  state.tab !== previous.tab ||
  state.pages[state.tab] !== previous.pages[state.tab];

/** A page opens at its top, whatever the last one was scrolled to. */
const useScrollTopOnNavigate = () => {
  const viewportRef = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      useNavigationStore.subscribe((state, previous) => {
        if (isNewPage(state, previous)) {
          viewportRef.current?.scrollTo({ top: 0 });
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
  const fades = useHasChanged(tab);
  const viewportRef = useScrollTopOnNavigate();
  return (
    <>
      <TitleBar />
      <div className="flex min-h-0 flex-1 gap-8 px-5 pt-3">
        <RailColumn />
        {/* the bleed keeps focus rings and shadows at the content's edges inside the scroll clip */}
        <ScrollArea
          className="-mt-1 -mr-2.5 -ml-1 min-h-0 flex-1"
          mask={false}
          scrollbarGutter="stable"
          viewportClassName="px-1 pt-1 pb-10"
          viewportRef={viewportRef}
        >
          <main className="flex flex-col gap-4">
            <PermissionBanners />
            <div
              aria-labelledby={notchTabId(tab)}
              className={cn(fades && "e-fade-in")}
              id={TAB_PANEL_ID}
              key={tab}
              role="tabpanel"
            >
              <ActiveTab />
            </div>
          </main>
        </ScrollArea>
      </div>
    </>
  );
}
