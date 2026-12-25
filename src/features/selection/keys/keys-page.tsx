import { useFreshPromptLibrary } from "@/features/prompts/prompt-library-store";
import { KeySheet } from "@/features/selection/keys/key-sheet";
import {
  LanguageModelSummary,
  PromptsSummary,
} from "@/features/selection/keys/keys-summaries";

export function KeysPage() {
  useFreshPromptLibrary();
  return (
    <>
      <KeySheet />
      <PromptsSummary />
      <LanguageModelSummary />
    </>
  );
}
