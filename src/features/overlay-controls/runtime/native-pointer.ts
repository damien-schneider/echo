import { z } from "zod";

// from the Rust pointer monitors — a keyboard-free panel gets no pointer events from WebKit at all
export const OVERLAY_POINTER_EVENT = "overlay-pointer";

/// Window-local CSS pixels, so the page can hit-test with it directly.
export const OverlayPointerSchema = z.object({
  inside: z.boolean(),
  x: z.number(),
  y: z.number(),
});
export type OverlayPointer = z.infer<typeof OverlayPointerSchema>;
