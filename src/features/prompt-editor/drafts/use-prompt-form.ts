import { useState } from "react";
import { usePromptActions } from "@/components/settings/prompts/use-prompt-actions";
import {
  draftOf,
  hasUnsavedChanges,
  type PromptContent,
  type PromptEdits,
  usePromptDraftsStore,
} from "@/features/prompt-editor/drafts/prompt-drafts";
import {
  NEW_PROMPT_ID,
  usePromptEditorStore,
} from "@/features/prompts/prompt-editor-store";
import {
  type PromptEntry,
  usePromptLibraryStore,
} from "@/features/prompts/prompt-library-store";
import type { PromptSurface } from "@/features/prompts/prompt-surfaces";
import { errorDetail } from "@/lib/async/error-detail";
import { dataOr } from "@/lib/async/load-state";
import { tellOnFailure } from "@/lib/async/report-failure";
import { couldnt } from "@/lib/copy";

export const SAVE_FAILED = couldnt("save the prompt");

export interface PromptFormOptions {
  current: readonly PromptSurface[];
  /** Absent for a new prompt. */
  entry?: PromptEntry;
}

/** What the person has typed for a prompt, on top of what is saved. */
export const usePromptDraft = ({ current, entry }: PromptFormOptions) => {
  const id = entry?.id ?? NEW_PROMPT_ID;
  const edits = usePromptDraftsStore((s) => s.drafts[id]);
  const editDraft = usePromptDraftsStore((s) => s.edit);
  const dropDraft = usePromptDraftsStore((s) => s.drop);
  const saved = {
    instruction: entry?.instruction ?? "",
    name: entry?.name ?? "",
    picked: current,
  };
  return {
    draft: draftOf(saved, edits),
    drop: () => dropDraft(id),
    edit: (change: PromptEdits) => editDraft(id, change),
    id,
    isChanged: hasUnsavedChanges(saved, edits),
  };
};

/** Copying needs no change to have been made; saving does. */
const isComplete = ({ instruction, name }: PromptContent) =>
  name.trim() !== "" && instruction.trim() !== "";

const trimmedText = ({ instruction, name }: PromptContent) => ({
  instruction: instruction.trim(),
  name: name.trim(),
});

const useSavePrompt = ({ entry, ...options }: PromptFormOptions) => {
  const { draft, drop, isChanged } = usePromptDraft({ entry, ...options });
  const { save } = usePromptActions();
  const closeEditor = usePromptEditorStore((s) => s.close);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<{ detail?: string } | null>(null);
  // the saved text stays on screen while the editor closes, once its draft is gone
  const [savedDraft, setSavedDraft] = useState<PromptContent | null>(null);
  const canSave = isComplete(draft) && isChanged && !isSaving;
  return {
    canSave,
    error,
    save: async () => {
      if (!canSave) {
        return;
      }
      setIsSaving(true);
      setError(null);
      try {
        const savedId = await save({
          draft: trimmedText(draft),
          id: entry?.id,
          locked: entry?.locked ?? false,
          picked: draft.picked,
        });
        setSavedDraft(draft);
        drop();
        closeEditor(savedId);
      } catch (saveError) {
        setError({ detail: errorDetail(saveError, SAVE_FAILED) });
      } finally {
        setIsSaving(false);
      }
    },
    forgetSavedDraft: () => setSavedDraft(null),
    savedDraft,
  };
};

const neighbourOf = (entries: readonly PromptEntry[], id: string) => {
  const index = entries.findIndex((entry) => entry.id === id);
  return (entries[index + 1] ?? entries[index - 1])?.id ?? NEW_PROMPT_ID;
};

export const usePromptForm = (options: PromptFormOptions) => {
  const { draft, drop, edit, id } = usePromptDraft(options);
  const { forgetSavedDraft, savedDraft, ...saving } = useSavePrompt(options);
  const actions = usePromptActions();
  const library = usePromptLibraryStore((s) => s.library);
  const closeEditor = usePromptEditorStore((s) => s.close);
  const openEditor = usePromptEditorStore((s) => s.open);
  const [isDuplicating, setIsDuplicating] = useState(false);
  return {
    ...saving,
    canDuplicate: isComplete(draft) && !isDuplicating,
    close: () => closeEditor(id),
    draft: savedDraft ?? draft,
    duplicate: async () => {
      setIsDuplicating(true);
      await tellOnFailure(
        async () => openEditor(await actions.duplicate(trimmedText(draft))),
        "duplicate the prompt"
      );
      setIsDuplicating(false);
    },
    edit: (change: PromptEdits) => {
      // reopened before it finished closing: typing counts again
      forgetSavedDraft();
      edit(change);
    },
    id,
    locked: options.entry?.locked ?? false,
    remove: async () => {
      const next = neighbourOf(dataOr(library, []), id);
      if (await tellOnFailure(() => actions.remove(id), "delete the prompt")) {
        drop();
        closeEditor(next);
      }
    },
  };
};

export type PromptForm = ReturnType<typeof usePromptForm>;
