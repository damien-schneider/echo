import type { OsPlatform } from "@/lib/os";

const MAC_MODIFIERS: Record<string, string> = {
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

const pcModifiers = (platform: OsPlatform): Record<string, string> => {
  const logo = platform === "windows" ? "Win" : "Super";
  return {
    alt: "Alt",
    cmd: logo,
    command: logo,
    control: "Ctrl",
    ctrl: "Ctrl",
    meta: logo,
    option: "Alt",
    shift: "Shift",
    super: logo,
  };
};

const NAMED_KEYS: Record<string, string> = {
  backspace: "⌫",
  down: "↓",
  enter: "↩",
  escape: "Esc",
  fn: "fn",
  left: "←",
  right: "→",
  space: "Space",
  tab: "Tab",
  up: "↑",
};

const capitalise = (key: string) => key.charAt(0).toUpperCase() + key.slice(1);

/** Keycaps for a stored binding: "option+space" → ["⌥", "Space"] on a Mac, ["Alt", "Space"] elsewhere. */
export const shortcutKeyLabels = (
  binding: string | undefined,
  platform: OsPlatform
): string[] => {
  const modifiers = platform === "mac" ? MAC_MODIFIERS : pcModifiers(platform);
  return (binding ?? "")
    .split("+")
    .map((key) => key.trim().toLowerCase())
    .filter((key) => key !== "")
    .map((key) => modifiers[key] ?? NAMED_KEYS[key] ?? capitalise(key));
};

/** A binding in a sentence: "⌥ Space" on a Mac, "Ctrl Space" elsewhere. */
export const shortcutName = (
  binding: string | undefined,
  platform: OsPlatform,
  fallback = ""
) => shortcutKeyLabels(binding, platform).join(" ") || fallback;

/** Shift pressed twice saves the selection; detected by the backend, never rebound. */
export const SAVE_SELECTION_BINDING = "shift+shift";

/** Stable React keys for caps that can repeat (⇧ ⇧). */
export const withKeyIds = (labels: readonly string[]) =>
  labels.map((label, position) => ({
    id: `${label}-${labels.slice(0, position).filter((seen) => seen === label).length}`,
    label,
  }));
