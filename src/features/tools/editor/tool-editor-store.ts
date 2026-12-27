import { create } from "zustand";
import type { ToolDraft, ToolDrafts } from "@/features/tools/packs/tool-packs";
import { useFocusWhenDue } from "@/hooks/use-focus-when-due";

interface ToolEditorStore {
  /** Keeps what was written, so a closed editor loses nothing. */
  close: () => void;
  drafts: ToolDrafts;
  /** `focusId` takes the keyboard when the tool itself leaves the screen. */
  drop: (toolId: string, focusId?: string) => void;
  edit: (draft: ToolDraft) => void;
  /** The tool or pack that gets the keyboard back from a closed editor. */
  focusId: string | null;
  focusReturned: () => void;
  open: (toolId: string) => void;
  openId: string | null;
  start: (packId: string) => void;
}

const newTool = (packId: string): ToolDraft => ({
  packId,
  tool: {
    id: crypto.randomUUID(),
    name: "",
    steps: [{ kind: "open_app", name: "" }],
    used_when: "",
  },
});

export const useToolEditorStore = create<ToolEditorStore>((set) => ({
  close: () => set((state) => ({ focusId: state.openId, openId: null })),
  drafts: {},
  drop: (toolId, focusId = toolId) =>
    set((state) => {
      const { [toolId]: _, ...drafts } = state.drafts;
      return {
        drafts,
        focusId,
        openId: state.openId === toolId ? null : state.openId,
      };
    }),
  edit: (draft) =>
    set((state) => ({
      drafts: { ...state.drafts, [draft.tool.id]: draft },
    })),
  focusId: null,
  focusReturned: () => set({ focusId: null }),
  open: (openId) => set({ focusId: null, openId }),
  openId: null,
  start: (packId) => {
    const draft = newTool(packId);
    set((state) => ({
      drafts: { ...state.drafts, [draft.tool.id]: draft },
      focusId: null,
      openId: draft.tool.id,
    }));
  },
}));

/** Takes the focus the editor hands back to the tool or pack with this id. */
export const useToolFocusReturn = (id: string) =>
  useFocusWhenDue(
    useToolEditorStore((s) => s.focusId === id),
    useToolEditorStore((s) => s.focusReturned)
  );
