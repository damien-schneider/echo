import type { ReactNode } from "react";
import { LivePage } from "@/features/meetings/live/live-page";
import { PastPage } from "@/features/meetings/past/past-page";
import { MeetingSettingsPage } from "@/features/meetings/settings/meeting-settings-page";
import type { SubPageId } from "@/features/navigation/navigation";
import { useActivePage } from "@/features/navigation/navigation-store";
import { TabPage } from "@/features/shell/tab-page";

const MEETINGS_PAGES: Record<SubPageId<"meetings">, () => ReactNode> = {
  live: () => <LivePage />,
  past: () => <PastPage />,
  settings: () => <MeetingSettingsPage />,
};

export function MeetingsTab() {
  const page = useActivePage("meetings");
  return <TabPage tab="meetings">{MEETINGS_PAGES[page]()}</TabPage>;
}
