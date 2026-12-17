import type { ReactNode } from "react";
import { CapturesSettings } from "@/components/settings/captures/captures-settings";
import { HistorySettings } from "@/components/settings/history/history-settings";
import { KeyboardInputList } from "@/components/settings/history/keyboard-input-list";
import type { SubPageId } from "@/features/navigation/navigation";
import { useActivePage } from "@/features/navigation/navigation-store";
import { TabPage } from "@/features/shell/tab-page";

// All, Dictations and Files share HistorySettings until the History redesign filters it.
const HISTORY_PAGES: Record<SubPageId<"history">, () => ReactNode> = {
  all: () => <HistorySettings />,
  dictations: () => <HistorySettings />,
  typed: () => <KeyboardInputList />,
  captures: () => <CapturesSettings />,
  files: () => <HistorySettings />,
};

export function HistoryTab() {
  const page = useActivePage("history");
  return <TabPage tab="history">{HISTORY_PAGES[page]()}</TabPage>;
}
