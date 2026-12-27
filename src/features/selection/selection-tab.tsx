import type { ReactNode } from "react";
import { PromptsSettings } from "@/components/settings/prompts/prompts-settings";
import type { SubPageId } from "@/features/navigation/navigation";
import { useActivePage } from "@/features/navigation/navigation-store";
import { KeysPage } from "@/features/selection/keys/keys-page";
import { ModelPage } from "@/features/selection/model/model-page";
import { TabPage } from "@/features/shell/tab-page";
import { ToolsPage } from "@/features/tools/tools-page";

const SELECTION_PAGES: Record<SubPageId<"selection">, () => ReactNode> = {
  keys: () => <KeysPage />,
  prompts: () => <PromptsSettings />,
  tools: () => <ToolsPage />,
  model: () => <ModelPage />,
};

export function SelectionTab() {
  const page = useActivePage("selection");
  return <TabPage tab="selection">{SELECTION_PAGES[page]()}</TabPage>;
}
