import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { useEffect, useState } from "react";
import { z } from "zod";
import { useInvokeOnce } from "@/hooks/use-invoke-once";
import { dataOr } from "@/lib/async/load-state";
import { listenCancellable } from "@/lib/tauri-listener";

const WaylandShortcutsSchema = z.array(
  z.object({ has_printable_key: z.boolean(), id: z.string() })
);

const readIsWayland = () =>
  invoke<unknown>("is_wayland_session").then((wayland) => wayland === true);

const IsWaylandSchema = z.boolean();

/** Wayland can't paste or swallow shortcut keys for Echo; both pages adapt. */
export const useIsWayland = () =>
  dataOr(useInvokeOnce("is_wayland_session", IsWaylandSchema).load, false);

const typesOnWayland = (payload: unknown, bindingId: string) =>
  WaylandShortcutsSchema.safeParse(payload).data?.some(
    (shortcut) => shortcut.id === bindingId && shortcut.has_printable_key
  ) ?? false;

/** Wayland shortcuts don't swallow their keys: a printable key gets typed too. */
export const useTypesOnWayland = (bindingId: string) => {
  const [types, setTypes] = useState(false);
  useEffect(() => {
    const update = (payload: unknown) =>
      setTypes(typesOnWayland(payload, bindingId));
    readIsWayland()
      .then((wayland) => (wayland ? invoke("get_wayland_shortcuts") : []))
      .then(update)
      .catch(() => setTypes(false));
    const stopReady = listenCancellable(() =>
      listen("wayland-shortcuts-ready", (event) => update(event.payload))
    );
    const stopChanged = listenCancellable(() =>
      listen("wayland-shortcuts-changed", (event) => update(event.payload))
    );
    return () => {
      stopReady();
      stopChanged();
    };
  }, [bindingId]);
  return types;
};
