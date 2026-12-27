import {
  useShortcutKeys,
  useShortcutName,
} from "@/features/shortcuts/use-shortcut-names";

/** Keycaps of the Dictate shortcut; empty until settings load, and while they do nothing. */
export const useDictateKeys = () => useShortcutKeys("transcribe");

/** The Dictate shortcut in a sentence: "⌥ Space", or "your shortcut" while no keys can be named. */
export const useDictateShortcutName = () => useShortcutName("transcribe");
