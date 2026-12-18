import { type ReactNode, useEffect } from "react";
import { LivePage } from "@/features/meetings/live/live-page";
import { PastPage } from "@/features/meetings/past/past-page";
import { MeetingSettingsPage } from "@/features/meetings/settings/meeting-settings-page";
import { useMeetingsRailBadges } from "@/features/meetings/use-meetings-rail-badges";
import type { SubPageId } from "@/features/navigation/navigation";
import {
  useActivePage,
  useNavigationStore,
} from "@/features/navigation/navigation-store";
import { TabPage } from "@/features/shell/tab-page";
import { useMeetingStore } from "@/stores/meeting-store";

const MEETINGS_PAGES: Record<SubPageId<"meetings">, () => ReactNode> = {
  live: () => <LivePage />,
  past: () => <PastPage />,
  settings: () => <MeetingSettingsPage />,
};

type Navigation = ReturnType<typeof useNavigationStore.getState>;

const onPast = (state: Navigation) =>
  state.tab === "meetings" && state.pages.meetings === "past";

/** Past opened again while on it (its rail item), or left for another page: the meeting closes. */
const closesMeeting = (state: Navigation, previous: Navigation) => {
  if (!onPast(previous) || state.pages === previous.pages) {
    return false;
  }
  return onPast(state) || state.pages.meetings !== "past";
};

const useListWhenPastReopens = () => {
  useEffect(
    () =>
      useNavigationStore.subscribe((state, previous) => {
        if (closesMeeting(state, previous)) {
          useMeetingStore.getState().unselectMeeting();
        }
      }),
    []
  );
};

export function MeetingsTab() {
  const page = useActivePage("meetings");
  useListWhenPastReopens();
  useMeetingsRailBadges();
  return <TabPage tab="meetings">{MEETINGS_PAGES[page]()}</TabPage>;
}
