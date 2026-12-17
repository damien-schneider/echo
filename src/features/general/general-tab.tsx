import type { ReactNode } from "react";
import { IslandPage } from "@/features/general/island/island-page";
import { AdvancedPage } from "@/features/general/pages/advanced-page";
import { PrivacyPage } from "@/features/general/pages/privacy-page";
import { SoundsPage } from "@/features/general/pages/sounds-page";
import { StartupPage } from "@/features/general/pages/startup-page";
import { StoragePage } from "@/features/general/storage/storage-page";
import type { SubPageId } from "@/features/navigation/navigation";
import { useActivePage } from "@/features/navigation/navigation-store";
import { TabPage } from "@/features/shell/tab-page";

const GENERAL_PAGES: Record<SubPageId<"general">, () => ReactNode> = {
  advanced: () => <AdvancedPage />,
  island: () => <IslandPage />,
  privacy: () => <PrivacyPage />,
  sounds: () => <SoundsPage />,
  startup: () => <StartupPage />,
  storage: () => <StoragePage />,
};

export function GeneralTab() {
  const page = useActivePage("general");
  return <TabPage tab="general">{GENERAL_PAGES[page]()}</TabPage>;
}
