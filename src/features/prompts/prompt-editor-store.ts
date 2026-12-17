import { create } from "zustand";

export const NEW_PROMPT_ID = "new";

interface PromptEditorStore {
  close: () => void;
  /** The prompt whose editor is open, NEW_PROMPT_ID for a new one. */
  editingId: string | null;
  open: (id: string) => void;
}

export const usePromptEditorStore = create<PromptEditorStore>((set) => ({
  close: () => set({ editingId: null }),
  editingId: null,
  open: (id) => set({ editingId: id }),
}));
