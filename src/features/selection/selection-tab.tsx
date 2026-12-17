import type { ReactNode } from "react";
import { PolishModelsSettings } from "@/components/settings/models/models-settings";
import { PromptsSettings } from "@/components/settings/prompts/prompts-settings";
import type { SubPageId } from "@/features/navigation/navigation";
import { useActivePage } from "@/features/navigation/navigation-store";
import { TabPage } from "@/features/shell/tab-page";

// Keys and Prompts share PromptsSettings until the Selection redesign splits it.
const SELECTION_PAGES: Record<SubPageId<"selection">, () => ReactNode> = {
  keys: () => <PromptsSettings />,
  prompts: () => <PromptsSettings />,
  model: () => <PolishModelsSettings />,
};

export function SelectionTab() {
  const page = useActivePage("selection");
  return <TabPage tab="selection">{SELECTION_PAGES[page]()}</TabPage>;
}
