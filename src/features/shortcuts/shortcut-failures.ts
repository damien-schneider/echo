import { z } from "zod";
import { shortcutName } from "@/features/shortcuts/shortcut-keys";
import type { OsPlatform } from "@/lib/os";

/// Mirrors the Rust `ShortcutFailure` — the shortcut does nothing until its reason is dealt with.
const ShortcutFailureSchema = z.object({
  affectsEveryShortcut: z.boolean(),
  binding: z.string(),
  bindingId: z.string(),
  reason: z.string(),
});

export const ShortcutFailuresSchema = z.array(ShortcutFailureSchema);

export type ShortcutFailure = z.infer<typeof ShortcutFailureSchema>;

const KEYS_PAGE: Record<string, string> = {
  chat: "Selection › Keys",
  polish: "Selection › Keys",
  transcribe: "Dictate › Record",
};

export const shortcutFailureMessage = (
  { affectsEveryShortcut, binding }: ShortcutFailure,
  platform: OsPlatform
): string =>
  affectsEveryShortcut
    ? "Couldn’t turn on Echo’s shortcuts."
    : `Couldn’t turn on ${shortcutName(binding, platform, "a shortcut")}.`;

/** The backend's reason, then where to pick other keys when others could work. */
export const shortcutFailureRecovery = ({
  affectsEveryShortcut,
  bindingId,
  reason,
}: ShortcutFailure): string => {
  if (affectsEveryShortcut) {
    return reason;
  }
  const page = KEYS_PAGE[bindingId] ?? "Dictate › Record";
  return [reason.trim(), `Pick other keys in ${page}.`]
    .filter((sentence) => sentence !== "")
    .join(" ");
};
