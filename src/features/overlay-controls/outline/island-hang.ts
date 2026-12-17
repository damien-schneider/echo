import type {
  OverlayBox,
  OverlaySurface,
} from "@/features/overlay-controls/runtime/overlay-surface";

const PANEL_CORNER = 28;
const BAND_CORNER = 20;
export const PANEL_SHOULDER = 12;

/// The design's concave flare into the screen edge: wider for a panel than a band.
export const shoulderFor = (corner: number) => {
  if (corner >= PANEL_CORNER) {
    return PANEL_SHOULDER;
  }
  return corner >= BAND_CORNER ? 10 : 8;
};

export interface IslandHang {
  /// Bottom rounding of the body, the content root's own corner.
  corner: number;
  frame: OverlayBox;
  shoulder: number;
}

interface HangOptions {
  corner: number;
  frame: OverlayBox;
  origin: OverlaySurface["window"];
}

// the window's top is the screen's, so the frame lifts onto it and grows its shoulders sideways
export const hangFromTopEdge = ({
  corner,
  frame,
  origin,
}: HangOptions): IslandHang => {
  const room = Math.max(0, frame.x - origin.x);
  const shoulder = Math.min(shoulderFor(corner), room);
  return {
    corner,
    frame: {
      height: frame.height,
      width: frame.width + 2 * shoulder,
      x: frame.x - shoulder,
      y: origin.y,
    },
    shoulder,
  };
};
