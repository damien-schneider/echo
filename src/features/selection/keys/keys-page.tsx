import { useFreshPromptLibrary } from "@/features/prompts/prompt-library-store";
import { KeyLegend } from "@/features/selection/keys/key-legend";
import { KeySheet } from "@/features/selection/keys/key-sheet";
import {
  LanguageModelSummary,
  PromptsSummary,
} from "@/features/selection/keys/keys-summaries";

export function KeysPage() {
  useFreshPromptLibrary();
  return (
    <>
      <section aria-label="Keys" className="flex flex-col gap-7">
        <KeyLegend />
        <KeySheet />
      </section>
      <PromptsSummary />
      <LanguageModelSummary />
    </>
  );
}
