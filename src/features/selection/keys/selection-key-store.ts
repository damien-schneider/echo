import { create } from "zustand";
import type { SelectionKeyId } from "@/features/selection/keys/selection-keys";

interface SelectionKeyStore {
  select: (id: SelectionKeyId) => void;
  selected: SelectionKeyId;
}

/** Outlives the page: back from Prompts or Model, the same key is still open. */
export const useSelectionKeyStore = create<SelectionKeyStore>((set) => ({
  select: (selected) => set({ selected }),
  selected: "polish",
}));
