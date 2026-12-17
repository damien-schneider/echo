import type { PromptEntry } from "@/features/prompts/prompt-library-store";
import {
  choiceFromPromptRef,
  surfaceChoices,
} from "@/features/prompts/prompt-surfaces";
import type { ExampleEmphasis } from "@/features/settings/example-text";

/** Illustrative output of each built-in style for one spoken sentence. */
const STYLE_EXAMPLES: Record<string, string> = {
  none: "can you send the Voxtral build to Léa before standup tomorrow because she need it for test the island",
  correct:
    "Can you send the Voxtral build to Léa before standup tomorrow, because she needs it to test the island?",
  natural:
    "Could you send Léa the Voxtral build before tomorrow’s standup, since she needs it to test the island?",
  clear:
    "Please send Léa the Voxtral build before tomorrow’s standup. She needs it to test the island.",
  translate:
    "Pourrais-tu envoyer le build Voxtral à Léa avant le standup de demain ? Elle en a besoin pour tester l’île.",
};

export interface CleanupStyle {
  emphasis: ExampleEmphasis;
  example: string;
  inUse: boolean;
  label: string;
  value: string;
}

const emphasisFor = (distance: number): ExampleEmphasis => {
  if (distance === 0) {
    return "active";
  }
  return distance === 1 ? "near" : "far";
};

/** Off, the built-in styles, then your prompts; the further from the one in use, the fainter. */
export const cleanupStyles = (
  entries: readonly PromptEntry[],
  current: string | null | undefined
): CleanupStyle[] => {
  const choices = surfaceChoices("dictation", [...entries]);
  const chosen = choiceFromPromptRef(current);
  const activeIndex = Math.max(
    0,
    choices.findIndex((choice) => choice.value === chosen)
  );
  return choices.map((choice, index) => ({
    emphasis: emphasisFor(Math.abs(index - activeIndex)),
    example:
      STYLE_EXAMPLES[choice.value] ??
      entries.find((entry) => entry.id === choice.value)?.instruction ??
      "",
    inUse: index === activeIndex,
    label: index === activeIndex ? `${choice.label} · In use` : choice.label,
    value: choice.value,
  }));
};
