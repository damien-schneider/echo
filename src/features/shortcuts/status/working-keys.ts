import type { ShortcutFailure } from "@/features/shortcuts/shortcut-failures";
import { desktopKeys } from "@/features/shortcuts/status/desktop-keys";
import type { ShortcutBinding } from "@/lib/types";

export interface DesktopShortcut {
  id: string;
  trigger: string;
}

export interface ShortcutStatus {
  /** What a Wayland desktop bound; null where Echo binds its keys itself. */
  desktop: DesktopShortcut[] | null;
  failures: ShortcutFailure[];
}

/** Why a binding does nothing; a failure of the keys it had before says nothing about its new ones. */
export const failureOf = (
  binding: ShortcutBinding | undefined,
  failures: ShortcutFailure[]
) =>
  failures.find(
    ({ affectsEveryShortcut, binding: keys, bindingId }) =>
      bindingId === binding?.id &&
      (affectsEveryShortcut || keys === binding.current_binding)
  );

/** The keys that run a binding right now: undefined while none do, "" when the desktop doesn't name them. */
export const workingKeys = (
  binding: ShortcutBinding | undefined,
  { desktop, failures }: ShortcutStatus
) => {
  if (!binding || failureOf(binding, failures)) {
    return;
  }
  if (!desktop) {
    return binding.current_binding;
  }
  const bound = desktop.find(({ id }) => id === binding.id);
  return bound && desktopKeys(bound.trigger);
};
