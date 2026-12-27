import {
  shortcutKeyLabels,
  shortcutName,
} from "@/features/shortcuts/shortcut-keys";
import { useShortcutStatus } from "@/features/shortcuts/status/use-shortcut-status";
import { workingKeys } from "@/features/shortcuts/status/working-keys";
import { getNormalizedOsPlatform } from "@/lib/os";
import { useSetting } from "@/stores/settings-store";

/** What prose says before settings load, or while the keys do nothing. */
const STAND_IN_NAMES = {
  chat: "the Chat key",
  polish: "the Polish key",
  transcribe: "your shortcut",
} as const;

type ShortcutBindingId = keyof typeof STAND_IN_NAMES;

const useWorkingKeys = (id: ShortcutBindingId) =>
  workingKeys(useSetting("bindings")?.[id], useShortcutStatus());

export const useShortcutWorks = (id: ShortcutBindingId) =>
  useWorkingKeys(id) !== undefined;

/** Keycaps of a binding; empty until settings load, and while its keys do nothing. */
export const useShortcutKeys = (id: ShortcutBindingId) =>
  shortcutKeyLabels(useWorkingKeys(id), getNormalizedOsPlatform());

/** A binding in a sentence: "⌥ 1" on a Mac, "Alt 1" elsewhere. */
export const useShortcutName = (id: ShortcutBindingId) =>
  shortcutName(
    useWorkingKeys(id),
    getNormalizedOsPlatform(),
    STAND_IN_NAMES[id]
  );

export const usePolishShortcutName = () => useShortcutName("polish");
