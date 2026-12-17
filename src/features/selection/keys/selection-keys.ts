export const SELECTION_KEY_IDS = ["polish", "chat", "save"] as const;
export type SelectionKeyId = (typeof SELECTION_KEY_IDS)[number];

export const SELECTION_KEYS = {
  polish: { label: "Polish", promptLabel: "Polish prompt" },
  chat: { label: "Chat", promptLabel: "Chat prompt" },
  save: { label: "Save", promptLabel: null },
} as const satisfies Record<
  SelectionKeyId,
  { label: string; promptLabel: string | null }
>;

/** Shift pressed twice is detected by the backend; it cannot be rebound. */
export const SAVE_KEY_LABELS = ["⇧", "⇧"] as const;

/** "⌥ 1 · POLISH", "SHIFT TWICE · SAVE". */
export const keyLegendLabel = (id: SelectionKeyId, keys: readonly string[]) =>
  `${id === "save" ? "Shift twice" : keys.join(" ")} · ${SELECTION_KEYS[id].label}`.toUpperCase();

interface KeyLegendCopyOptions {
  id: SelectionKeyId;
  /** Name of the prompt the key runs; undefined while prompts load or for free chat. */
  promptName?: string;
  saveEnabled: boolean;
}

export const keyLegendCopy = ({
  id,
  promptName,
  saveEnabled,
}: KeyLegendCopyOptions) => {
  if (id === "polish") {
    return `Rewrites the selection in place with your ${promptName ?? "Polish"} prompt.`;
  }
  if (id === "chat") {
    return promptName
      ? `Opens the island on the selection and runs ${promptName}.`
      : "Opens the island so you can ask about the selection.";
  }
  return saveEnabled
    ? "Saves the selection to History."
    : "Off. Turn it on to save the selection to History.";
};
