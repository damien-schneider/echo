export interface ShortcutKeys {
  mac: readonly string[];
  pc: readonly string[];
}

export const defaultShortcuts = {
  chat: { mac: ["⌥", "2"], pc: ["Alt", "2"] },
  dictate: { mac: ["⌥", "Space"], pc: ["Ctrl", "Space"] },
  polish: { mac: ["⌥", "1"], pc: ["Alt", "1"] },
  saveSelection: { mac: ["⇧", "⇧"], pc: ["Shift", "Shift"] },
} as const satisfies Record<string, ShortcutKeys>;

/** Wayland shortcuts don't swallow the keys, so Echo defaults to Ctrl Shift Space there. */
export const waylandDictateKeys = ["Ctrl", "Shift", "Space"] as const;

/** Keys in a sentence: "⌥ Space", "Ctrl Space". */
export const keysInProse = (keys: readonly string[]) => keys.join(" ");
