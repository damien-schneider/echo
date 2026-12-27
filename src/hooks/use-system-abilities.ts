import { useEffect } from "react";
import { z } from "zod";
import { create } from "zustand";
import { readCommand } from "@/lib/async/load-state";

/** Mirrors the Rust `SystemAbilities`, the only place that decides them. */
const SystemAbilitiesSchema = z.object({
  /** Into other apps. Where it is false, a text can only be left on the clipboard. */
  canPaste: z.boolean(),
  /** Where it is false, Polish and Chat work on the text copied last. */
  canReadSelections: z.boolean(),
  canRecordTypedText: z.boolean(),
  canRunVoiceCommands: z.boolean(),
  canSaveWithDoubleShift: z.boolean(),
});

export type SystemAbilities = z.infer<typeof SystemAbilitiesSchema>;

/** Why something is missing, in the same words wherever a screen has to say it. */
export const MISSING_ABILITY = {
  canPaste: "Wayland can’t paste for Echo: the text waits on your clipboard.",
  canReadSelections:
    "Copy the text first. Wayland doesn’t show Echo what you select.",
  canRecordTypedText:
    "Only on a Mac for now. Here Echo can’t skip an app such as your password manager, so it never keeps what you type.",
  canSaveWithDoubleShift:
    "Wayland doesn’t show Echo the Shift key or what you select.",
} as const satisfies Partial<Record<keyof SystemAbilities, string>>;

interface SystemAbilitiesStore {
  abilities: SystemAbilities;
  isRead: boolean;
  read: () => Promise<void>;
}

const useSystemAbilitiesStore = create<SystemAbilitiesStore>((set, get) => ({
  // Holds for the few milliseconds a new window waits for the answer
  abilities: {
    canPaste: true,
    canReadSelections: true,
    canRecordTypedText: true,
    canRunVoiceCommands: true,
    canSaveWithDoubleShift: true,
  },
  isRead: false,
  read: async () => {
    if (get().isRead) {
      return;
    }
    set({ isRead: true });
    try {
      set({
        abilities: await readCommand(
          "get_system_abilities",
          SystemAbilitiesSchema
        ),
      });
    } catch (error) {
      console.error("What this system can do is unknown:", error);
    }
  },
}));

/** What this system lets Echo do. It never changes while Echo runs, so each window asks once. */
export const useSystemAbilities = () => {
  useEffect(() => {
    useSystemAbilitiesStore.getState().read();
  }, []);
  return useSystemAbilitiesStore((state) => state.abilities);
};
