import {
  arcCurve,
  type EdgeCircle,
  type EdgeCurve,
  type EdgePoint,
  pointOnCircle,
} from "@/features/overlay-controls/motion/silhouette-geometry";
import { isSideDockedSurface } from "@/features/overlay-controls/overlay-presentation";
import type { OverlayMode } from "@/features/overlay-controls/recording-overlay-state";
import type {
  OverlayAnchor,
  OverlaySurface,
} from "@/features/overlay-controls/runtime/overlay-surface";

export interface ResidentOutline {
  /// Body rounding away from the edge.
  corner: number;
  /// Concave flare into the edge.
  shoulder: number;
}

/// Outlines for the sizes in outline/resident-geometry.json (RESTING_SLIVER, HOVER_TOOLBAR, SIDE_DOCK in surface.rs), shoulders included.
const RESTING_OUTLINE: ResidentOutline = { corner: 4, shoulder: 4 };
const OPENED_OUTLINE: ResidentOutline = { corner: 20, shoulder: 10 };
// round ends: the 28 px buttons sit 10 in from every side, so 14 + 10 = 24, half the width
const SIDE_OUTLINE: ResidentOutline = { corner: 24, shoulder: 10 };
const UNDOCKED_OUTLINE: ResidentOutline = { corner: 0, shoulder: 0 };

const QUARTER = Math.PI / 2;

interface SilhouetteBox {
  anchor: OverlayAnchor;
  height: number;
  width: number;
}

type SilhouetteSegment =
  | { points: EdgeCurve; verb: "C" }
  | { points: readonly [EdgePoint]; verb: "L" | "M" };

const round = (value: number) => Math.round(value * 1000) / 1000;

// the shoulders run along the anchored edge; depth grows away from the screen
const projectEdgePoint = (box: SilhouetteBox, point: EdgePoint) => {
  if (box.anchor === "bottom") {
    return { x: point.along, y: box.height - point.depth };
  }
  if (box.anchor === "left") {
    return { x: point.depth, y: point.along };
  }
  if (box.anchor === "right") {
    return { x: box.width - point.depth, y: point.along };
  }
  return { x: point.along, y: point.depth };
};

// `inset` slides the panel along the edge: a lifted body stays where it sat docked
const drawSegment = (
  box: SilhouetteBox,
  segment: SilhouetteSegment,
  inset: number
) => {
  const drawn = segment.points
    .map((point) =>
      projectEdgePoint(box, { along: point.along + inset, depth: point.depth })
    )
    .map((point) => `${round(point.x)} ${round(point.y)}`)
    .join(" ");
  return `${segment.verb} ${drawn}`;
};

const curve = (points: EdgeCurve): SilhouetteSegment => ({
  points,
  verb: "C",
});
const line = (point: EdgePoint): SilhouetteSegment => ({
  points: [point],
  verb: "L",
});

interface PanelEdge {
  /// Convex rounding of every corner off the screen edge.
  corner: number;
  depth: number;
  /// Concave flare into the screen; 0 for a surface hanging off nothing.
  shoulder: number;
  span: number;
}

const panelStart = ({
  corner,
  depth,
  shoulder,
}: PanelEdge): SilhouetteSegment[] => {
  const isDocked = shoulder > 0;
  const near: EdgeCircle = isDocked
    ? { center: { along: 0, depth: shoulder }, radius: shoulder }
    : { center: { along: corner, depth: corner }, radius: corner };
  const enter = isDocked ? -QUARTER : 3 * QUARTER;
  const far = {
    center: { along: shoulder + corner, depth: depth - corner },
    radius: corner,
  };
  return [
    { points: [pointOnCircle(near, enter)], verb: "M" },
    curve(arcCurve(near, enter, isDocked ? 0 : Math.PI)),
    line({ along: shoulder, depth: depth - corner }),
    curve(arcCurve(far, Math.PI, QUARTER)),
  ];
};

const farEndCircle = ({ corner, depth, shoulder, span }: PanelEdge) => ({
  center: { along: span - shoulder - corner, depth: depth - corner },
  radius: corner,
});

const panelEnd = (edge: PanelEdge): SilhouetteSegment[] => {
  const { corner, shoulder, span } = edge;
  const isDocked = shoulder > 0;
  const near: EdgeCircle = isDocked
    ? { center: { along: span, depth: shoulder }, radius: shoulder }
    : { center: { along: span - corner, depth: corner }, radius: corner };
  const footing = isDocked
    ? arcCurve(near, Math.PI, 3 * QUARTER)
    : arcCurve(near, 0, -QUARTER);
  return [
    curve(arcCurve(farEndCircle(edge), QUARTER, 0)),
    line({ along: span - shoulder, depth: isDocked ? shoulder : corner }),
    curve(footing),
  ];
};

interface DockSilhouetteOptions extends SilhouetteBox {
  /// Body rounding off the edge — a lifted panel needs it, border-radius cannot reach a panel ending mid-frame.
  corner?: number;
  /// Shoulders retract into the body instead of stretching it — the ends stay where they sat docked.
  isLifted?: boolean;
  shoulder: number;
}

/// Concave shoulders melt the island into the edge it hangs from; with none it traces its own box.
export const dockSilhouettePath = ({
  corner = 0,
  isLifted = false,
  shoulder,
  ...box
}: DockSilhouetteOptions) => {
  const isSide = box.anchor === "left" || box.anchor === "right";
  const span = isSide ? box.height : box.width;
  const depth = isSide ? box.width : box.height;
  if (!(span > 0 && depth > 0)) {
    return "none";
  }
  const fittedShoulder = Math.max(0, Math.min(shoulder, depth / 2, span / 4));
  const inset = isLifted ? fittedShoulder : 0;
  const flare = isLifted ? 0 : fittedShoulder;
  const bodySpan = span - 2 * inset;
  // a flared body may round wider than its shoulders, as long as the flank between them stays straight
  const roundness =
    flare > 0
      ? Math.max(flare, Math.min(corner, depth - flare, bodySpan / 2 - flare))
      : Math.min(corner, depth / 2, bodySpan / 2);
  const edge: PanelEdge = {
    corner: Math.max(0, roundness),
    depth,
    shoulder: flare,
    span: bodySpan,
  };
  const segments = [
    ...panelStart(edge),
    line({ along: edge.span - edge.shoulder - edge.corner, depth }),
    ...panelEnd(edge),
  ];
  const outline = segments
    .map((segment) => drawSegment(box, segment, inset))
    .join(" ");
  return `path("${outline} Z")`;
};

/// A message hangs by the outline it measures; only a resident takes one from its dock.
export const residentOutline = (
  surface: Pick<OverlaySurface, "anchor" | "presentation">,
  mode: OverlayMode
): ResidentOutline => {
  if (surface.presentation !== "docked") {
    return UNDOCKED_OUTLINE;
  }
  if (isSideDockedSurface(surface)) {
    return SIDE_OUTLINE;
  }
  return mode === "compact" ? RESTING_OUTLINE : OPENED_OUTLINE;
};
