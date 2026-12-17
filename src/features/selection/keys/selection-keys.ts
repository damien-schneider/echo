import type { OsPlatform } from "@/lib/os";

const MAC_KEYS: Record<string, string> = {
  alt: "⌥",
  cmd: "⌘",
  command: "⌘",
  control: "⌃",
  ctrl: "⌃",
  meta: "⌘",
  option: "⌥",
  shift: "⇧",
  super: "⌘",
};

const PC_KEYS: Record<string, string> = {
  alt: "Alt",
  cmd: "Win",
  command: "Win",
  control: "Ctrl",
  ctrl: "Ctrl",
  meta: "Super",
  option: "Alt",
  shift: "Shift",
  super: "Super",
};

const NAMED_KEYS: Record<string, string> = {
  fn: "fn",
  space: "Space",
};

const keyLabel = (key: string, platform: OsPlatform) => {
  const lower = key.toLowerCase();
  const modifiers = platform === "mac" ? MAC_KEYS : PC_KEYS;
  return (
    modifiers[lower] ??
    NAMED_KEYS[lower] ??
    key.charAt(0).toUpperCase() + key.slice(1)
  );
};

/** "Alt+1" → ["⌥", "1"] on a Mac, ["Alt", "1"] elsewhere. */
export const bindingKeyLabels = (binding: string, platform: OsPlatform) =>
  binding
    .split("+")
    .filter((key) => key !== "")
    .map((key) => keyLabel(key, platform));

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

/** Stable React keys for caps that can repeat (⇧ ⇧). */
export const withKeyIds = (labels: readonly string[]) =>
  labels.map((label, position) => ({
    id: `${label}-${labels.slice(0, position).filter((seen) => seen === label).length}`,
    label,
  }));
