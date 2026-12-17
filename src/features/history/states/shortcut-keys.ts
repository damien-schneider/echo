const MAC_SYMBOLS: Record<string, string> = {
  cmd: "⌘",
  command: "⌘",
  control: "⌃",
  ctrl: "⌃",
  option: "⌥",
  shift: "⇧",
};

const WORDS: Record<string, string> = {
  alt: "Alt",
  backspace: "⌫",
  control: "Ctrl",
  ctrl: "Ctrl",
  down: "↓",
  enter: "↩",
  escape: "Esc",
  left: "←",
  right: "→",
  shift: "Shift",
  space: "Space",
  super: "Super",
  tab: "Tab",
  up: "↑",
};

const capitalize = (key: string) =>
  key.length === 0 ? key : key.charAt(0).toUpperCase() + key.slice(1);

/** Keycap labels for a stored binding: "option+space" → ["⌥", "Space"] on a Mac. */
export const shortcutKeys = (binding: string, isMac: boolean): string[] =>
  binding
    .split("+")
    .map((key) => key.trim().toLowerCase())
    .filter((key) => key.length > 0)
    .map(
      (key) =>
        (isMac ? MAC_SYMBOLS[key] : undefined) ?? WORDS[key] ?? capitalize(key)
    );
