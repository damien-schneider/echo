import { invoke } from "@tauri-apps/api/core";
import { useEffect } from "react";
import {
  OVERLAY_MENU_COMMAND,
  OVERLAY_WARNING_COMMAND,
} from "@/features/overlay-controls/runtime/overlay-windows";

/// The webview's own right-click menu offers a page reload — the HUD offers the app instead.
export const useOverlayMenu = () => {
  useEffect(() => {
    const openMenu = (event: MouseEvent) => {
      event.preventDefault();
      invoke(OVERLAY_MENU_COMMAND).catch(() => {
        invoke(OVERLAY_WARNING_COMMAND, {
          message: "Couldn’t open the island menu. Try again.",
        }).catch(() => undefined);
      });
    };
    document.addEventListener("contextmenu", openMenu);
    return () => {
      document.removeEventListener("contextmenu", openMenu);
    };
  }, []);
};
