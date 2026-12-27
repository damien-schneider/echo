import { useEffect } from "react";
import { z } from "zod";
import { create } from "zustand";
import { latestOnly } from "@/lib/async/latest-only";
import {
  LOADING,
  type Load,
  readCommand,
  settle,
} from "@/lib/async/load-state";
import { useSettingsStore } from "@/stores/settings-store";

export const PromptEntrySchema = z.object({
  id: z.string(),
  instruction: z.string(),
  locked: z.boolean(),
  name: z.string(),
});

export type PromptEntry = z.infer<typeof PromptEntrySchema>;

const PromptEntriesSchema = z.array(PromptEntrySchema);

// The page and the island both reload it: only the newest read lands.
const readLibrary = latestOnly(() =>
  settle(() => readCommand("list_prompts", PromptEntriesSchema))
);

interface PromptLibraryStore {
  library: Load<PromptEntry[]>;
  load: () => Promise<void>;
}

export const usePromptLibraryStore = create<PromptLibraryStore>((set) => ({
  library: LOADING,
  load: async () => {
    const read = await readLibrary();
    if (read.current) {
      set({ library: read.value });
    }
  },
}));

/** Reloads the library and the settings that point at it; the island changes both. */
export const useFreshPromptLibrary = () => {
  const library = usePromptLibraryStore((s) => s.library);
  const load = usePromptLibraryStore((s) => s.load);
  const refreshSettings = useSettingsStore((s) => s.refreshSettings);
  useEffect(() => {
    load();
    refreshSettings();
  }, [load, refreshSettings]);
  return library;
};
