import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import type { z } from "zod";

// teardown may beat the subscribe promise — the late unlisten fires at once so nothing leaks
export const listenCancellable = (
  subscribe: () => Promise<UnlistenFn>
): UnlistenFn => {
  let active = true;
  let unlisten: UnlistenFn | undefined;

  subscribe()
    .then((fn) => {
      if (active) {
        unlisten = fn;
      } else {
        fn();
      }
    })
    .catch((error: unknown) => {
      console.error("listenCancellable: subscribe failed", error);
    });

  return () => {
    active = false;
    unlisten?.();
  };
};

/** Listens to an event whose payload must match `schema`; anything else is dropped. */
export const listenParsed = <T>(
  event: string,
  schema: z.ZodType<T>,
  handle: (payload: T) => unknown
) =>
  listen<unknown>(event, ({ payload }) => {
    const parsed = schema.safeParse(payload);
    if (parsed.success) {
      handle(parsed.data);
    }
  });
