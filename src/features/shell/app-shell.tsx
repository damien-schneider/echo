import { ScrollArea } from "@ctrl-ui/react/ui/scroll-area";
import type { ComponentType } from "react";
import { AccessibilityPermissions } from "@/components/accessibility-permissions";
import { MicrophonePermissions } from "@/components/microphone-permissions";
import { DictateTab } from "@/features/dictate/dictate-tab";
import { GeneralTab } from "@/features/general/general-tab";
import { HistoryTab } from "@/features/history/history-tab";
import { MeetingsTab } from "@/features/meetings/meetings-tab";
import type { TabId } from "@/features/navigation/navigation";
import { useNavigationStore } from "@/features/navigation/navigation-store";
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

/** Main window: title bar with the island tabs, rail on the left, active tab on the right. */
export function AppShell() {
  const tab = useNavigationStore((state) => state.tab);
  const ActiveTab = TAB_PAGES[tab];
  return (
    <>
      <TitleBar />
      <div className="flex min-h-0 flex-1 gap-8 px-5 pt-3">
        <RailColumn />
        <ScrollArea
          className="min-h-0 flex-1"
          mask={false}
          viewportClassName="pb-10"
        >
          <main className="flex flex-col gap-4">
            <AccessibilityPermissions />
            <MicrophonePermissions />
            <ActiveTab />
          </main>
        </ScrollArea>
      </div>
    </>
  );
}
