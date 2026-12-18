import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { z } from "zod";
import { shortcutName } from "@/features/shortcuts/shortcut-keys";
import type { OsPlatform } from "@/lib/os";

/// Mirrors the Rust `ShortcutFailure` — the shortcut does nothing until its reason is dealt with.
const ShortcutFailureSchema = z.object({
  binding: z.string(),
  bindingId: z.string(),
  reason: z.string(),
});

export type ShortcutFailure = z.infer<typeof ShortcutFailureSchema>;

export const parseShortcutFailure = (
  payload: unknown
): ShortcutFailure | null => {
  const parsed = ShortcutFailureSchema.safeParse(payload);
  return parsed.success ? parsed.data : null;
};

const KEYS_PAGE: Record<string, string> = {
  chat: "Selection › Keys",
  polish: "Selection › Keys",
  transcribe: "Dictate › Record",
};

export const shortcutFailureMessage = (
  { binding }: ShortcutFailure,
  platform: OsPlatform
): string =>
  `Couldn’t turn on ${shortcutName(binding, platform, "a shortcut")}.`;

/** The backend's reason, then where to pick other keys. */
export const shortcutFailureRecovery = ({
  bindingId,
  reason,
}: ShortcutFailure): string => {
  const page = KEYS_PAGE[bindingId] ?? "Dictate › Record";
  return [reason.trim(), `Pick other keys in ${page}.`]
    .filter((sentence) => sentence !== "")
    .join(" ");
};

/// Registration runs before any window exists, so a new window reads what it missed.
export const readShortcutFailures = async (): Promise<ShortcutFailure[]> => {
  const failures = await invoke<unknown>("get_shortcut_failures");
  return z.array(ShortcutFailureSchema).parse(failures);
};

export const subscribeShortcutFailures = (
  onFailure: (failure: ShortcutFailure) => void
): Promise<UnlistenFn> =>
  listen<unknown>("shortcut-registration-failed", (event) => {
    const failure = parseShortcutFailure(event.payload);
    if (failure) {
      onFailure(failure);
    }
  });
