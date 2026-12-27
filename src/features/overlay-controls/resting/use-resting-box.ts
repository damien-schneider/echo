import type { ResolvedValues } from "motion/react";
import { useEffect, useEffectEvent, useLayoutEffect, useRef } from "react";
import {
  drawnBoxOf,
  type RestingIsland,
  restsOn,
  sameRestingIsland,
} from "@/features/overlay-controls/resting/resting-box";
import {
  type OverlayBox,
  type OverlaySurface,
  toScreenBox,
} from "@/features/overlay-controls/runtime/overlay-surface";

interface RestingBoxOptions {
  /// Where the island is headed on the screen; null until its content is measured.
  frame: OverlayBox | null;
  onChange?: (island: RestingIsland) => void;
  surface: OverlaySurface;
  toCanvas: (box: OverlayBox) => OverlayBox;
}

/// Tells where the island lies in its window, and takes it back before each move.
export const useRestingBox = ({
  frame,
  onChange,
  surface,
  toCanvas,
}: RestingBoxOptions) => {
  const drawn = useRef<OverlayBox | null>(null);
  const told = useRef<RestingIsland | null>(null);
  const origin = surface.window;
  const tell = (box: OverlayBox | null) => {
    const next = { box, origin };
    if (told.current !== null && sameRestingIsland(told.current, next)) {
      return;
    }
    told.current = next;
    onChange?.(next);
  };
  const compare = () => {
    const isResting = frame !== null && restsOn(drawn.current, toCanvas(frame));
    tell(isResting ? toScreenBox(frame, { x: -origin.x, y: -origin.y }) : null);
  };
  // on every commit: a new target takes the old box back before the first frame that leaves it
  useLayoutEffect(compare);
  const takeBack = useEffectEvent(() => tell(null));
  useEffect(() => () => takeBack(), []);
  return (latest: ResolvedValues) => {
    drawn.current = drawnBoxOf(latest);
    compare();
  };
};
