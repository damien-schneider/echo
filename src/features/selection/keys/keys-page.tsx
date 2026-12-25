import { useState } from "react";
import { useFreshPromptLibrary } from "@/components/settings/prompts/prompts-settings";
import { KeySheet } from "@/features/selection/keys/key-sheet";
import {
  PromptsSummary,
  RewritingModelSummary,
} from "@/features/selection/keys/keys-summaries";
import type { SelectionKeyId } from "@/features/selection/keys/selection-keys";
import { useSelectionKeyFacts } from "@/features/selection/keys/use-selection-key-facts";

export function KeysPage() {
  useFreshPromptLibrary();
  const [selected, setSelected] = useState<SelectionKeyId>("polish");
  const facts = useSelectionKeyFacts();
  return (
    <>
      <KeySheet facts={facts} onSelect={setSelected} selected={selected} />
      <PromptsSummary />
      <RewritingModelSummary />
    </>
  );
}
