import { shortcutName } from "@/features/shortcuts/shortcut-keys";
import type { OsPlatform } from "@/lib/os";
import type { PasteMethod } from "@/lib/types";

export interface PasteMethodOption {
  description: string;
  label: string;
  value: PasteMethod;
}

/** The system paste keys in a sentence: "⌘ V" on a Mac, "Ctrl V" elsewhere. */
export const pasteKeysName = (platform: OsPlatform) =>
  shortcutName(platform === "mac" ? "cmd+v" : "ctrl+v", platform);

export const shiftInsertName = (platform: OsPlatform) =>
  shortcutName("shift+insert", platform);

const PASTE_METHODS_BY_PLATFORM: Record<OsPlatform, readonly PasteMethod[]> = {
  // Typing it out duplicates text on macOS, so the backend only offers it on Linux.
  linux: ["ctrl_v", "direct", "shift_insert", "clipboard_only"],
  mac: ["ctrl_v", "clipboard_only"],
  windows: ["ctrl_v", "shift_insert", "clipboard_only"],
};

const describe = (method: PasteMethod, platform: OsPlatform) => {
  const keys = pasteKeysName(platform);
  const shiftInsert = shiftInsertName(platform);
  const options: Record<PasteMethod, Omit<PasteMethodOption, "value">> = {
    clipboard_only: {
      description: `Nothing is pasted. Press ${keys} when you’re ready.`,
      label: "Copy only",
    },
    ctrl_v: {
      description: "Fastest. Works in almost every app.",
      label: `Paste with ${keys}`,
    },
    direct: {
      description: "For apps that block paste. Slower on long text.",
      label: "Type it out",
    },
    shift_insert: {
      description: `For terminals that ignore ${keys}.`,
      label: `Paste with ${shiftInsert}`,
    },
  };
  return { ...options[method], value: method };
};

/** How text can arrive on this system; Wayland can only copy. */
export const pasteMethodOptions = (
  platform: OsPlatform,
  isWayland: boolean
): PasteMethodOption[] =>
  (isWayland
    ? (["clipboard_only"] as const)
    : PASTE_METHODS_BY_PLATFORM[platform]
  ).map((method) => describe(method, platform));
