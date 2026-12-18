import { usePromptLibraryStore } from "@/features/prompts/prompt-library-store";
import type { SelectionKeyId } from "@/features/selection/keys/selection-keys";
import {
  SAVE_SELECTION_BINDING,
  shortcutKeyLabels,
} from "@/features/shortcuts/shortcut-keys";
import { getNormalizedOsPlatform } from "@/lib/os";
import type { ShortcutBinding } from "@/lib/types";
import { useSetting } from "@/stores/settings-store";

export interface SelectionKeyFacts {
  binding?: ShortcutBinding;
  keys: readonly string[];
  promptName?: string;
}

/** Live bindings and prompt names behind the Polish, Chat and Save keys. */
export const useSelectionKeyFacts = (): Record<
  SelectionKeyId,
  SelectionKeyFacts
> => {
  const bindings = useSetting("bindings");
  const polishPrompt = useSetting("polish_prompt");
  const chatPrompt = useSetting("chat_prompt");
  const library = usePromptLibraryStore((s) => s.library);
  const platform = getNormalizedOsPlatform();
  const promptName = (id: string | null | undefined) =>
    library.status === "ready"
      ? library.data.find((entry) => entry.id === id)?.name
      : undefined;
  const bound = (id: "chat" | "polish"): SelectionKeyFacts => {
    const binding = bindings?.[id];
    return {
      binding,
      keys: binding ? shortcutKeyLabels(binding.current_binding, platform) : [],
    };
  };
  return {
    chat: { ...bound("chat"), promptName: promptName(chatPrompt) },
    polish: { ...bound("polish"), promptName: promptName(polishPrompt) },
    save: { keys: shortcutKeyLabels(SAVE_SELECTION_BINDING, platform) },
  };
};
