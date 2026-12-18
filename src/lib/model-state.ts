import type { UnlistenFn } from "@tauri-apps/api/event";
import { z } from "zod";
import { listenParsed } from "@/lib/tauri-listener";

export type ModelState = "Unloaded" | "Loading" | "Ready" | "Error";

/** The backend's model-state-changed payload, read by the window tint and the model store. */
export const ModelStateEventSchema = z.object({
  error: z.string().nullish(),
  event_type: z.enum([
    "loading_started",
    "loading_completed",
    "loading_failed",
    "unloaded",
  ]),
  model_id: z.string().nullish(),
  model_name: z.string().nullish(),
});
export type ModelStateEvent = z.infer<typeof ModelStateEventSchema>;

export const initialModelState = (): ModelState => "Unloaded";

export const nextModelState = (
  current: ModelState,
  event: ModelStateEvent
): ModelState => {
  switch (event.event_type) {
    case "loading_started":
      return "Loading";
    case "loading_completed":
      // Guard against late events after unload resurrecting "Ready".
      return current === "Loading" ? "Ready" : current;
    case "loading_failed":
      return current === "Loading" ? "Error" : current;
    case "unloaded":
      return "Unloaded";
    default:
      return current;
  }
};

// onChange fires only on derived-state transition (reference-identity stable).
export const subscribeModelState = (
  onChange: (state: ModelState) => void
): Promise<UnlistenFn> => {
  let current = initialModelState();
  onChange(current);
  return listenParsed("model-state-changed", ModelStateEventSchema, (event) => {
    const next = nextModelState(current, event);
    if (next !== current) {
      current = next;
      onChange(current);
    }
  });
};
