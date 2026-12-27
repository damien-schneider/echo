export const SELECTION_KEY_IDS = ["polish", "chat", "save"] as const;
export type SelectionKeyId = (typeof SELECTION_KEY_IDS)[number];

export const SELECTION_KEY_LABELS = {
  polish: "Polish",
  chat: "Chat",
  save: "Save",
} as const satisfies Record<SelectionKeyId, string>;
