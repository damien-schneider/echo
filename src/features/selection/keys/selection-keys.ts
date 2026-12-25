export const SELECTION_KEY_IDS = ["polish", "chat", "save"] as const;
export type SelectionKeyId = (typeof SELECTION_KEY_IDS)[number];

export const SELECTION_KEYS = {
  polish: {
    does: "Replaces the text you selected.",
    label: "Polish",
  },
  chat: {
    does: "Answers in the island.",
    label: "Chat",
  },
  save: {
    does: "Keeps it in History.",
    label: "Save",
  },
} as const satisfies Record<SelectionKeyId, { does: string; label: string }>;

/** Shift pressed twice is detected by the backend; it cannot be rebound. */
export const SAVE_KEY_LABELS = ["⇧", "⇧"] as const;
