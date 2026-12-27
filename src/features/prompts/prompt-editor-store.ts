import type { RefObject } from "react";
import { create } from "zustand";
import { useFocusWhenDue } from "@/hooks/use-focus-when-due";

export const NEW_PROMPT_ID = "new";

interface PromptEditorStore {
  /** Closes the editor and hands focus to the prompt it leaves behind. */
  close: (focusId: string) => void;
  /** The prompt whose editor is open, NEW_PROMPT_ID for a new one. */
  editingId: string | null;
  focusId: string | null;
  focusReturned: () => void;
  giveFocus: (id: string) => void;
  open: (id: string) => void;
}

export const usePromptEditorStore = create<PromptEditorStore>((set) => ({
  close: (focusId) => set({ editingId: null, focusId }),
  editingId: null,
  focusId: null,
  focusReturned: () => set({ focusId: null }),
  giveFocus: (focusId) => set({ focusId }),
  open: (id) => set({ editingId: id, focusId: null }),
}));

/** Takes the focus an editor hands back to the prompt with this id. */
export const useFocusReturn = (
  id: string | null
): RefObject<HTMLButtonElement | null> => {
  const isDue = usePromptEditorStore((s) => id !== null && s.focusId === id);
  return useFocusWhenDue(
    isDue,
    usePromptEditorStore((s) => s.focusReturned)
  );
};
