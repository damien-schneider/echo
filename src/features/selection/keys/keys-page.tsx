import { useState } from "react";
import { useFreshPromptLibrary } from "@/components/settings/prompts/prompts-settings";
import { KeyLegend } from "@/features/selection/keys/key-legend";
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
      <section aria-label="Keys" className="flex flex-col gap-7">
        <KeyLegend facts={facts} selected={selected} />
        <KeySheet facts={facts} onSelect={setSelected} selected={selected} />
      </section>
      <PromptsSummary />
      <RewritingModelSummary />
    </>
  );
}
