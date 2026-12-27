import { listen } from "@tauri-apps/api/event";
import { useEffect } from "react";
import { z } from "zod";
import { create } from "zustand";
import { ShortcutFailuresSchema } from "@/features/shortcuts/shortcut-failures";
import type { ShortcutStatus } from "@/features/shortcuts/status/working-keys";
import { latestOnly } from "@/lib/async/latest-only";
import { readCommand } from "@/lib/async/load-state";

const DesktopShortcutsSchema = z
  .array(z.object({ id: z.string(), trigger: z.string() }))
  .nullable();

const STATUS_EVENTS = [
  "shortcut-registration-failed",
  "shortcut-failure-cleared",
  "wayland-shortcuts-ready",
  "wayland-shortcuts-changed",
];

interface ShortcutStatusStore extends ShortcutStatus {
  follow: () => Promise<void>;
  isFollowing: boolean;
}

const readStatus = latestOnly(
  async (): Promise<ShortcutStatus> => ({
    desktop: await readCommand("get_wayland_shortcuts", DesktopShortcutsSchema),
    failures: await readCommand(
      "get_shortcut_failures",
      ShortcutFailuresSchema
    ),
  })
);

const warnUnavailable = (error: unknown) =>
  console.warn("The state of the shortcuts is unavailable:", error);

const useShortcutStatusStore = create<ShortcutStatusStore>((set, get) => {
  const refresh = async () => {
    try {
      const read = await readStatus();
      if (read.current) {
        set(read.value);
      }
    } catch (error) {
      warnUnavailable(error);
    }
  };
  return {
    desktop: null,
    failures: [],
    // Shortcuts register before any window exists: listen first, then read what was missed
    follow: async () => {
      if (get().isFollowing) {
        return;
      }
      set({ isFollowing: true });
      await Promise.all(
        STATUS_EVENTS.map((event) =>
          listen(event, refresh).catch(warnUnavailable)
        )
      );
      await refresh();
    },
    isFollowing: false,
  };
});

/** Which shortcuts work in this window's Echo, read once and followed for as long as the window lives. */
export const useShortcutStatus = (): ShortcutStatus => {
  useEffect(() => {
    useShortcutStatusStore.getState().follow();
  }, []);
  return {
    desktop: useShortcutStatusStore((state) => state.desktop),
    failures: useShortcutStatusStore((state) => state.failures),
  };
};
