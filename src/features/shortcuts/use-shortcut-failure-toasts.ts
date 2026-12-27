import { useEffect, useRef } from "react";
import { toast } from "sonner";
import {
  shortcutFailureMessage,
  shortcutFailureRecovery,
} from "@/features/shortcuts/shortcut-failures";
import { useShortcutStatus } from "@/features/shortcuts/status/use-shortcut-status";
import { getNormalizedOsPlatform } from "@/lib/os";

/// A failed registration is invisible otherwise: the key just does nothing.
export const useShortcutFailureToasts = () => {
  const announced = useRef(new Set<string>());
  const { failures } = useShortcutStatus();

  useEffect(() => {
    for (const failure of failures) {
      const key = failure.affectsEveryShortcut
        ? failure.reason
        : `${failure.bindingId}:${failure.binding}`;
      if (!announced.current.has(key)) {
        announced.current.add(key);
        toast.error(
          shortcutFailureMessage(failure, getNormalizedOsPlatform()),
          { description: shortcutFailureRecovery(failure) }
        );
      }
    }
  }, [failures]);
};
