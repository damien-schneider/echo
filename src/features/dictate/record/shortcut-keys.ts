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
  meta: "Win",
  option: "Alt",
  shift: "Shift",
  super: "Win",
};

const capitalise = (key: string) => key.charAt(0).toUpperCase() + key.slice(1);

const keyLabel = (key: string, platform: OsPlatform) => {
  const lower = key.toLowerCase();
  if (lower === "fn") {
    return "fn";
  }
  const named = platform === "mac" ? MAC_KEYS[lower] : PC_KEYS[lower];
  return named ?? capitalise(lower);
};

/** "option+space" → ["⌥", "Space"] on a Mac, ["Alt", "Space"] elsewhere. */
export const shortcutKeyLabels = (binding: string, platform: OsPlatform) =>
  binding
    .split("+")
    .map((key) => key.trim())
    .filter((key) => key.length > 0)
    .map((key) => keyLabel(key, platform));

export const startedWithFact = (keys: readonly string[], holdToTalk: boolean) =>
  `${keys.join(" ")}, ${holdToTalk ? "held down" : "pressed once"}`;
