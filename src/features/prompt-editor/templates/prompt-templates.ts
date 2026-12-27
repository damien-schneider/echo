import { variableTag } from "@/features/prompt-editor/variables/prompt-variables";

export interface PromptTemplate {
  instruction: string;
  name: string;
}

/** Starting points for an empty prompt; Reply also shows what a variable is for. */
export const PROMPT_TEMPLATES: readonly PromptTemplate[] = [
  {
    instruction:
      "Say this in fewer words. Keep every request, fact, name, number and date.",
    name: "Shorter",
  },
  {
    instruction:
      "Make this warmer and more relaxed, like a note to a colleague I get on with. Keep the meaning.",
    name: "Friendlier",
  },
  {
    instruction:
      "Turn this into a short list, one idea per line, each line starting with a dash. Keep names, numbers and dates as they are.",
    name: "List",
  },
  {
    instruction: `Write a short reply to ${variableTag("clipboard")}. The text says what I want to answer. Match the tone and the language of the message, and leave out any signature.`,
    name: "Reply",
  },
];
