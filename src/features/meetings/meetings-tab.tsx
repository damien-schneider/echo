import type { ReactNode } from "react";
import { MeetingPage } from "@/components/meeting/meeting-page";
import { MeetingSettings } from "@/components/meeting/meeting-settings";
import { MeetingModelsSection } from "@/components/settings/models/meeting-model-rows";
import type { SubPageId } from "@/features/navigation/navigation";
import { useActivePage } from "@/features/navigation/navigation-store";
import { TabPage } from "@/features/shell/tab-page";

// MeetingPage switches between idle, live and detail views on its own.
const MEETINGS_PAGES: Record<SubPageId<"meetings">, () => ReactNode> = {
  live: () => <MeetingPage />,
  past: () => <MeetingPage />,
  settings: () => (
    <>
      <MeetingSettings />
      <MeetingModelsSection />
    </>
  ),
};

export function MeetingsTab() {
  const page = useActivePage("meetings");
  return <TabPage tab="meetings">{MEETINGS_PAGES[page]()}</TabPage>;
}
