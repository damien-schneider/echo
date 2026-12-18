import {
  shortcutKeyLabels,
  shortcutName,
} from "@/features/shortcuts/shortcut-keys";
import { getNormalizedOsPlatform } from "@/lib/os";
import { useSetting } from "@/stores/settings-store";

/** What prose says before settings load. */
const UNLOADED_NAMES = {
  chat: "the Chat key",
  polish: "the Polish key",
  transcribe: "your shortcut",
} as const;

export type ShortcutBindingId = keyof typeof UNLOADED_NAMES;

const useCurrentBinding = (id: ShortcutBindingId) =>
  useSetting("bindings")?.[id]?.current_binding;

/** Keycaps of a binding; empty until settings load. */
export const useShortcutKeys = (id: ShortcutBindingId) =>
  shortcutKeyLabels(useCurrentBinding(id), getNormalizedOsPlatform());

/** A binding in a sentence: "⌥ 1" on a Mac, "Alt 1" elsewhere. */
export const useShortcutName = (id: ShortcutBindingId) =>
  shortcutName(
    useCurrentBinding(id),
    getNormalizedOsPlatform(),
    UNLOADED_NAMES[id]
  );

export const usePolishShortcutName = () => useShortcutName("polish");

export const useChatShortcutName = () => useShortcutName("chat");
