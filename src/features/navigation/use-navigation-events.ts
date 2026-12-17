import { listen } from "@tauri-apps/api/event";
import { useEffect } from "react";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { listenCancellable } from "@/lib/tauri-listener";

/** Backend, island and other windows open a page with `open-settings-section` "<tab>[/<page>]". */
export function useNavigationEvents() {
  const openDestination = useNavigationStore((state) => state.openDestination);
  useEffect(
    () =>
      listenCancellable(() =>
        listen<unknown>("open-settings-section", (event) => {
          openDestination(event.payload);
        })
      ),
    [openDestination]
  );
}
