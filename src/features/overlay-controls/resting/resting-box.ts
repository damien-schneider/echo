import type { ResolvedValues } from "motion/react";
import type {
  OverlayBox,
  OverlaySurface,
} from "@/features/overlay-controls/runtime/overlay-surface";

/// Window-local, so it holds only while the window keeps the origin it was laid out for.
export interface RestingIsland {
  box: OverlayBox | null;
  origin: OverlaySurface["window"];
}

// under a pixel nothing moves on screen: the spring's tail need not be waited out
const REST_TOLERANCE = 0.5;

const isNear = (a: number, b: number) => Math.abs(a - b) <= REST_TOLERANCE;

export const drawnBoxOf = ({
  height,
  width,
  x,
  y,
}: ResolvedValues): OverlayBox | null =>
  typeof height === "number" &&
  typeof width === "number" &&
  typeof x === "number" &&
  typeof y === "number"
    ? { height, width, x, y }
    : null;

export const restsOn = (drawn: OverlayBox | null, target: OverlayBox | null) =>
  drawn !== null &&
  target !== null &&
  isNear(drawn.height, target.height) &&
  isNear(drawn.width, target.width) &&
  isNear(drawn.x, target.x) &&
  isNear(drawn.y, target.y);

const sameBox = (a: OverlayBox | null, b: OverlayBox | null) =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.height === b.height &&
    a.width === b.width &&
    a.x === b.x &&
    a.y === b.y);

export const sameRestingIsland = (a: RestingIsland, b: RestingIsland) =>
  a.origin.x === b.origin.x &&
  a.origin.y === b.origin.y &&
  sameBox(a.box, b.box);
