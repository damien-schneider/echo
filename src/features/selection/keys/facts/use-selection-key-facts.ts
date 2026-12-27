import {
  type PromptEntry,
  usePromptLibraryStore,
} from "@/features/prompts/prompt-library-store";
import type { SelectionKeyId } from "@/features/selection/keys/selection-keys";
import {
  SAVE_SELECTION_BINDING,
  shortcutKeyLabels,
} from "@/features/shortcuts/shortcut-keys";
import { useShortcutKeys } from "@/features/shortcuts/use-shortcut-names";
import {
  type SystemAbilities,
  useSystemAbilities,
} from "@/hooks/use-system-abilities";
import type { Load } from "@/lib/async/load-state";
import { getNormalizedOsPlatform, type OsPlatform } from "@/lib/os";
import { useSetting, useSettingOrDefault } from "@/stores/settings-store";

interface SelectionKeyFacts {
  does: string;
  /** Empty while pressing them does nothing. */
  keys: readonly string[];
  promptName?: string;
}

interface SelectionKeySources {
  abilities: Pick<
    SystemAbilities,
    "canReadSelections" | "canSaveWithDoubleShift"
  >;
  chatKeys: readonly string[];
  chatPrompt: string | null | undefined;
  library: Load<PromptEntry[]>;
  platform: OsPlatform;
  polishKeys: readonly string[];
  polishPrompt: string | null | undefined;
  savesWithDoubleShift: boolean;
}

const promptNameIn = (
  library: Load<PromptEntry[]>,
  id: string | null | undefined
) =>
  library.status === "ready"
    ? library.data.find((entry) => entry.id === id)?.name
    : undefined;

export const selectionKeyFacts = ({
  abilities: { canReadSelections, canSaveWithDoubleShift },
  chatKeys,
  chatPrompt,
  library,
  platform,
  polishKeys,
  polishPrompt,
  savesWithDoubleShift,
}: SelectionKeySources): Record<SelectionKeyId, SelectionKeyFacts> => ({
  chat: {
    does: "Answers in the island.",
    keys: chatKeys,
    promptName: promptNameIn(library, chatPrompt),
  },
  polish: {
    does: canReadSelections
      ? "Replaces the text you selected."
      : "Rewrites the text you copied.",
    keys: polishKeys,
    promptName: promptNameIn(library, polishPrompt),
  },
  save: {
    does: canSaveWithDoubleShift
      ? "Keeps it in History."
      : "Doesn’t work on Wayland.",
    keys:
      canSaveWithDoubleShift && savesWithDoubleShift
        ? shortcutKeyLabels(SAVE_SELECTION_BINDING, platform)
        : [],
  },
});

export const useSelectionKeyFacts = () =>
  selectionKeyFacts({
    abilities: useSystemAbilities(),
    chatKeys: useShortcutKeys("chat"),
    chatPrompt: useSetting("chat_prompt"),
    library: usePromptLibraryStore((state) => state.library),
    platform: getNormalizedOsPlatform(),
    polishKeys: useShortcutKeys("polish"),
    polishPrompt: useSetting("polish_prompt"),
    savesWithDoubleShift: useSettingOrDefault("double_shift_capture_enabled"),
  });
