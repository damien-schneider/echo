import { create } from "zustand";
import type { SelectionKeyId } from "@/features/selection/keys/selection-keys";

interface SelectionKeyStore {
  select: (id: SelectionKeyId) => void;
  selected: SelectionKeyId;
}

/** The key being set up on Selection › Keys; the legend and the sheet follow it. */
export const useSelectionKeyStore = create<SelectionKeyStore>((set) => ({
  select: (selected) => set({ selected }),
  selected: "polish",
}));
