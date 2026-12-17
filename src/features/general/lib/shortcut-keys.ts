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
  super: "Super",
};

const keyLabel = (key: string) =>
  key.length === 1
    ? key.toUpperCase()
    : key.charAt(0).toUpperCase() + key.slice(1);

/** "option+space" → ["⌥", "Space"] on a Mac, ["Alt", "Space"] elsewhere. */
export const shortcutKeyLabels = (
  binding: string | undefined,
  platform: OsPlatform
): string[] => {
  const names = platform === "mac" ? MAC_KEYS : PC_KEYS;
  return (binding ?? "")
    .split("+")
    .map((key) => key.trim().toLowerCase())
    .filter((key) => key !== "")
    .map((key) => names[key] ?? keyLabel(key));
};
