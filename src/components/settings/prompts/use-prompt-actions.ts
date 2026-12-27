import { invoke } from "@tauri-apps/api/core";
import { z } from "zod";
import { copyName } from "@/features/prompt-editor/drafts/copy-name";
import { usePromptLibraryStore } from "@/features/prompts/prompt-library-store";
import {
  PROMPT_SURFACES,
  type PromptSurface,
  type SurfacePromptRefs,
  surfaceChanges,
} from "@/features/prompts/prompt-surfaces";
import { dataOr } from "@/lib/async/load-state";
import { useSetting, useSettingsStore } from "@/stores/settings-store";

interface PromptDraft {
  instruction: string;
  name: string;
}

interface SavePromptOptions {
  draft: PromptDraft;
  /** Absent for a new prompt. */
  id?: string;
  /** Built-in prompts keep their text; only where they run can change. */
  locked: boolean;
  picked: readonly PromptSurface[];
}

const AddedPromptSchema = z.object({ id: z.string() });

const addPrompt = async (draft: PromptDraft) =>
  AddedPromptSchema.parse(await invoke("add_prompt", { ...draft })).id;

export const useSurfacePromptRefs = (): SurfacePromptRefs => ({
  chat: useSetting("chat_prompt") ?? null,
  dictation: useSetting("dictation_prompt") ?? null,
  polish: useSetting("polish_prompt") ?? null,
});

export const usePromptActions = () => {
  const library = usePromptLibraryStore((s) => s.library);
  const loadLibrary = usePromptLibraryStore((s) => s.load);
  const refreshSettings = useSettingsStore((s) => s.refreshSettings);
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const refs = useSurfacePromptRefs();
  // Deleting a prompt can reset the surfaces that used it.
  const reloadAfter = async (change: Promise<unknown>) => {
    await change;
    await Promise.all([loadLibrary(), refreshSettings()]);
  };
  const writePrompt = async ({ draft, id, locked }: SavePromptOptions) => {
    if (id === undefined) {
      return addPrompt(draft);
    }
    if (!locked) {
      await invoke("update_prompt", { id, ...draft });
    }
    return id;
  };
  const save = async (options: SavePromptOptions) => {
    const promptId = await writePrompt(options);
    const changes = surfaceChanges({
      picked: options.picked,
      promptId,
      refs,
    });
    await Promise.all(
      changes.map(({ prompt, surface }) =>
        updateSetting(PROMPT_SURFACES[surface].setting, prompt)
      )
    );
    await loadLibrary();
    return promptId;
  };
  const duplicate = async ({ instruction, name }: PromptDraft) => {
    const taken = dataOr(library, []).map((entry) => entry.name);
    const id = await addPrompt({ instruction, name: copyName(name, taken) });
    await loadLibrary();
    return id;
  };
  return {
    duplicate,
    remove: (id: string) => reloadAfter(invoke("delete_prompt", { id })),
    save,
  };
};
