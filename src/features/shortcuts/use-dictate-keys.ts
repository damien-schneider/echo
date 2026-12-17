import { shortcutKeyLabels } from "@/features/shortcuts/shortcut-keys";
import { getNormalizedOsPlatform } from "@/lib/os";
import { useSetting } from "@/stores/settings-store";

/** Keycaps of the Dictate shortcut; empty until settings load. */
export const useDictateKeys = () =>
  shortcutKeyLabels(
    useSetting("bindings")?.transcribe?.current_binding,
    getNormalizedOsPlatform()
  );

/** The Dictate shortcut in a sentence: "⌥ Space", or "your shortcut" before settings load. */
export const useDictateShortcutName = () => {
  const keys = useDictateKeys();
  return keys.length > 0 ? keys.join(" ") : "your shortcut";
};
