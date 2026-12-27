import { z } from "zod";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  PROMPT_SURFACE_IDS,
  type PromptSurface,
} from "@/features/prompts/prompt-surfaces";

export interface PromptContent {
  instruction: string;
  name: string;
  picked: readonly PromptSurface[];
}

/** Only what the person touched: anything else keeps following what is saved. */
export type PromptEdits = Partial<PromptContent>;

const StoredDraftsSchema = z.object({
  drafts: z.record(
    z.string(),
    z.object({
      instruction: z.string().optional(),
      name: z.string().optional(),
      picked: z.array(z.enum(PROMPT_SURFACE_IDS)).optional(),
    })
  ),
});

export const storedDrafts = (stored: unknown): Record<string, PromptEdits> => {
  const parsed = StoredDraftsSchema.safeParse(stored);
  return parsed.success ? parsed.data.drafts : {};
};

export const draftOf = (
  saved: PromptContent,
  edits: PromptEdits | undefined
): PromptContent => ({ ...saved, ...edits });

const isSamePick = (
  picked: readonly PromptSurface[],
  saved: readonly PromptSurface[]
) =>
  picked.length === saved.length &&
  picked.every((surface) => saved.includes(surface));

export const hasUnsavedChanges = (
  saved: PromptContent,
  edits: PromptEdits | undefined
) => {
  const draft = draftOf(saved, edits);
  return (
    draft.name.trim() !== saved.name.trim() ||
    draft.instruction.trim() !== saved.instruction.trim() ||
    !isSamePick(draft.picked, saved.picked)
  );
};

interface PromptDraftsStore {
  /** By prompt id. */
  drafts: Record<string, PromptEdits>;
  drop: (id: string) => void;
  edit: (id: string, edits: PromptEdits) => void;
}

/** Stored on this computer: quitting Echo mid-sentence loses nothing. */
export const usePromptDraftsStore = create<PromptDraftsStore>()(
  persist(
    (set) => ({
      drafts: {},
      drop: (id) =>
        set(({ drafts: { [id]: _dropped, ...drafts } }) => ({ drafts })),
      edit: (id, edits) =>
        set(({ drafts }) => ({
          drafts: { ...drafts, [id]: { ...drafts[id], ...edits } },
        })),
    }),
    {
      merge: (stored, current) => ({
        ...current,
        drafts: storedDrafts(stored),
      }),
      name: "echo-prompt-drafts",
      partialize: ({ drafts }) => ({ drafts }),
    }
  )
);
