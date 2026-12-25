import type { PromptEntry } from "@/features/prompts/prompt-library-store";
import { surfaceChoices } from "@/features/prompts/prompt-surfaces";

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
  example: string;
  label: string;
  value: string;
}

/** Off, the built-in styles, then your prompts, each with what it writes. */
export const cleanupStyles = (
  entries: readonly PromptEntry[]
): CleanupStyle[] =>
  surfaceChoices("dictation", [...entries]).map(({ label, value }) => ({
    example:
      STYLE_EXAMPLES[value] ??
      entries.find((entry) => entry.id === value)?.instruction ??
      "",
    label,
    value,
  }));
