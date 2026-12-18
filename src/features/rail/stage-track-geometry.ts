const ROW_HEIGHT = 32;
const ROW_PITCH = 34;
const DOT_SPACING = 6;
const DOT_CLEARANCE = 5;

interface StageTrackInput {
  /** Stage whose rail item shows a red alert instead of a bead. */
  alert?: number;
  count: number;
  current: number;
}

export interface StageBead {
  kind: "done" | "next";
  y: number;
}

export interface StageTrackGeometry {
  beads: StageBead[];
  doneLine: { from: number; to: number } | null;
  dots: number[];
}

export const centreOf = (index: number) => ROW_HEIGHT / 2 + index * ROW_PITCH;

/** Port of the design's rail-track.js: y positions in px from the top of the rail list. */
export const stageTrackGeometry = ({
  count,
  current,
  alert = -1,
}: StageTrackInput): StageTrackGeometry => {
  const stages = Array.from({ length: count }, (_, index) => index);
  const upcoming = stages.filter((index) => index > current);
  const dots: number[] = [];
  for (
    let y = centreOf(current) + 9;
    y < centreOf(count - 1) - 3;
    y += DOT_SPACING
  ) {
    if (
      !upcoming.some((index) => Math.abs(centreOf(index) - y) < DOT_CLEARANCE)
    ) {
      dots.push(y);
    }
  }
  const beads = stages.flatMap((index): StageBead[] => {
    if (index < current) {
      return [{ kind: "done", y: centreOf(index) }];
    }
    if (index > current && index !== alert) {
      return [{ kind: "next", y: centreOf(index) }];
    }
    return [];
  });
  return {
    beads,
    dots,
    doneLine:
      current > 0 ? { from: centreOf(0), to: centreOf(current) - 7 } : null,
  };
};
