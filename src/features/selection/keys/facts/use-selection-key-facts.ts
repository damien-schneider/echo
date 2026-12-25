import {
  type PromptEntry,
  usePromptLibraryStore,
} from "@/features/prompts/prompt-library-store";
import type { SelectionKeyId } from "@/features/selection/keys/selection-keys";
import {
  SAVE_SELECTION_BINDING,
  shortcutKeyLabels,
} from "@/features/shortcuts/shortcut-keys";
import type { Load } from "@/lib/async/load-state";
import { getNormalizedOsPlatform, type OsPlatform } from "@/lib/os";
import type { Settings, ShortcutBinding } from "@/lib/types";
import { useSetting } from "@/stores/settings-store";

interface SelectionKeyFacts {
  binding?: ShortcutBinding;
  keys: readonly string[];
  promptName?: string;
}

interface SelectionKeySources {
  bindings: Settings["bindings"] | undefined;
  chatPrompt: string | null | undefined;
  library: Load<PromptEntry[]>;
  platform: OsPlatform;
  polishPrompt: string | null | undefined;
}

export const selectionKeyFacts = ({
  bindings,
  chatPrompt,
  library,
  platform,
  polishPrompt,
}: SelectionKeySources): Record<SelectionKeyId, SelectionKeyFacts> => {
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

export const useSelectionKeyFacts = () =>
  selectionKeyFacts({
    bindings: useSetting("bindings"),
    chatPrompt: useSetting("chat_prompt"),
    library: usePromptLibraryStore((state) => state.library),
    platform: getNormalizedOsPlatform(),
    polishPrompt: useSetting("polish_prompt"),
  });
