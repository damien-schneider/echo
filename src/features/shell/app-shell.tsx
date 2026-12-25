import { ScrollArea } from "@ctrl-ui/react/ui/scroll-area";
import { type ComponentType, useEffect, useRef } from "react";
import { CrossFade } from "@/features/cross-fade/cross-fade";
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

const useScrollTopOnNavigate = () => {
  const viewportRef = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      useNavigationStore.subscribe((state, previous) => {
        if (isNewPage(state, previous)) {
          // Next frame, after the swap: the outgoing page's exit copy is taken where it was read.
          requestAnimationFrame(() =>
            viewportRef.current?.scrollTo({ behavior: "instant", top: 0 })
          );
        }
      }),
    []
  );
  return viewportRef;
};

// Pages fade out under the title bar; rows scrolled into view stop below it.
const UNDER_TITLE_BAR =
  "scroll-pt-13 mask-t-from-[calc(100%-52px)] mask-t-to-[calc(100%-32px)]";

export function AppShell() {
  const tab = useNavigationStore((state) => state.tab);
  const ActiveTab = TAB_PAGES[tab];
  const viewportRef = useScrollTopOnNavigate();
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
              <div
                aria-labelledby={notchTabId(tab)}
                id={TAB_PANEL_ID}
                role="tabpanel"
              >
                <CrossFade swapKey={tab}>
                  <ActiveTab />
                </CrossFade>
              </div>
            </main>
          </div>
        </ScrollArea>
      </div>
    </>
  );
}
