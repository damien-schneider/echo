import {
  dockShoulder,
  dockSilhouettePath,
} from "@/features/overlay-controls/motion/dock-silhouette";
import {
  type IslandCornerRadii,
  type IslandShape,
  islandCornerRadii,
  PILL_RADIUS,
} from "@/features/overlay-controls/motion/island-corners";
import {
  hangFromTopEdge,
  type IslandHang,
} from "@/features/overlay-controls/outline/island-hang";
import {
  hasDockGearSlot,
  isSideDockedSurface,
} from "@/features/overlay-controls/overlay-presentation";
import type { OverlayMode } from "@/features/overlay-controls/recording-overlay-state";
import {
  bridgeToNotch,
  type IslandSize,
  islandFrame,
  type OverlayBox,
  type OverlaySurface,
  spanTheNotch,
  toScreenBox,
} from "@/features/overlay-controls/runtime/overlay-surface";

const DRAG_LIFT_SCALE = 0.985;

export const isResidentMode = (mode: OverlayMode) =>
  mode === "compact" || mode === "actions";

interface MorphFrameOptions {
  corners: IslandCornerRadii | null;
  mode: OverlayMode;
  size: IslandSize | null;
  surface: OverlaySurface;
}

interface MorphFrame {
  bridgesNotch: boolean;
  frame: OverlayBox;
  hang: IslandHang | null;
  isMeasured: boolean;
  shoulder: number;
  strip: number;
}

interface HangOptions {
  corners: IslandCornerRadii | null;
  frame: OverlayBox;
  isResident: boolean;
  surface: OverlaySurface;
}

// a message hangs off the top edge on concave shoulders; a resident dock keeps its own outline
const hangOf = ({ corners, frame, isResident, surface }: HangOptions) =>
  isResident || surface.anchor !== "top" || corners === null
    ? null
    : hangFromTopEdge({
        corner: corners.borderBottomLeftRadius,
        frame,
        origin: surface.window,
      });

// content-sized, then stretched up over the notch — the bridged box reads as the cut-out itself, widened
export const morphFrame = ({
  corners,
  mode,
  size,
  surface,
}: MorphFrameOptions): MorphFrame => {
  const box = toScreenBox(surface.island, surface.window);
  const isResident = isResidentMode(mode);
  // unmeasured surface keeps its frame — the island expands from the pill, not the reserved box
  const measured =
    isResident || size !== null
      ? toScreenBox(
          islandFrame({
            anchor: surface.anchor,
            box: surface.island,
            size: isResident ? null : size,
          }),
          surface.window
        )
      : null;
  const content = measured ?? box;
  const bridged = bridgeToNotch(
    isResident ? content : spanTheNotch(content, box, surface),
    surface
  );
  const bridgesNotch = bridged.strip > 0;
  const shoulder = dockShoulder(surface);
  const hang =
    measured === null
      ? null
      : hangOf({ corners, frame: bridged.frame, isResident, surface });
  return {
    bridgesNotch,
    frame: hang?.frame ?? bridged.frame,
    hang,
    isMeasured: measured !== null,
    shoulder,
    strip: bridged.strip,
  };
};

const islandShape = (
  mode: OverlayMode,
  surface: OverlaySurface,
  corners: IslandCornerRadii | null
): IslandShape => {
  if (isResidentMode(mode)) {
    return isSideDockedSurface(surface) ? "surface" : "pill";
  }
  return corners ?? "surface";
};

interface MorphTargetOptions {
  bridgesNotch: boolean;
  corners: IslandCornerRadii | null;
  frame: OverlayBox;
  hang: IslandHang | null;
  isDragging: boolean;
  isMeasured: boolean;
  mode: OverlayMode;
  revealsGear: boolean;
  shoulder: number;
  strip: number;
  surface: OverlaySurface;
}

const SQUARE: IslandCornerRadii = {
  borderBottomLeftRadius: 0,
  borderBottomRightRadius: 0,
  borderTopLeftRadius: 0,
  borderTopRightRadius: 0,
};

const frameTarget = (frame: OverlayBox, isMeasured: boolean) =>
  isMeasured
    ? { height: frame.height, width: frame.width, x: frame.x, y: frame.y }
    : {};

// the outline draws every curve, so the box itself stays square under it
const hangingTarget = (hang: IslandHang, frame: OverlayBox) => ({
  ...SQUARE,
  clipPath: dockSilhouettePath({
    anchor: "top",
    corner: hang.corner,
    height: frame.height,
    shoulder: hang.shoulder,
    width: frame.width,
  }),
  scale: 1,
  ...frameTarget(frame, true),
});

// silhouette rides the same spring as the box, so the shoulders never sit off the edge mid-morph
const dockedTarget = ({
  bridgesNotch,
  corners,
  frame,
  isDragging,
  isMeasured,
  mode,
  revealsGear,
  shoulder,
  strip,
  surface,
}: MorphTargetOptions) => ({
  ...islandCornerRadii({
    anchor: surface.anchor,
    bridgeBand: bridgesNotch ? frame.height - strip : null,
    isDragging,
    presentation: surface.presentation,
    shape: islandShape(mode, surface, corners),
  }),
  // never "none": motion interpolates path to path, and a swap would snap the silhouette
  clipPath: dockSilhouettePath({
    anchor: surface.anchor,
    // round buttons sit in a pill whenever the toolbar floats free of the edge
    corner:
      isSideDockedSurface(surface) || mode === "actions" ? PILL_RADIUS : 0,
    gear: hasDockGearSlot(surface, mode)
      ? { revealed: revealsGear }
      : undefined,
    height: frame.height,
    isLifted: isDragging,
    shoulder,
    width: frame.width,
  }),
  scale: isDragging ? DRAG_LIFT_SCALE : 1,
  ...frameTarget(frame, isMeasured),
});

export const islandMorphTarget = (options: MorphTargetOptions) =>
  options.hang
    ? hangingTarget(options.hang, options.frame)
    : dockedTarget(options);
