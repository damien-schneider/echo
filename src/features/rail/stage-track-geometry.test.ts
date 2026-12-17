import { describe, expect, it } from "bun:test";
import { stageTrackGeometry } from "@/features/rail/stage-track-geometry";

describe("the Dictate stage track", () => {
  it("centres each bead on its 32px row, 34px apart", () => {
    const { beads } = stageTrackGeometry({ count: 5, current: 0 });
    expect(beads.map((bead) => bead.y)).toEqual([50, 84, 118, 152]);
  });

  it("marks stages before the current one done and the rest next", () => {
    const { beads } = stageTrackGeometry({ count: 5, current: 2 });
    expect(beads).toEqual([
      { kind: "done", y: 16 },
      { kind: "done", y: 50 },
      { kind: "next", y: 118 },
      { kind: "next", y: 152 },
    ]);
  });

  it("draws the lit line from the first stage to just above the current one", () => {
    expect(stageTrackGeometry({ count: 5, current: 3 }).doneLine).toEqual({
      from: 16,
      to: 111,
    });
    expect(stageTrackGeometry({ count: 5, current: 0 }).doneLine).toBeNull();
  });

  it("dots the way ahead every 6px without touching the beads", () => {
    const { dots, beads } = stageTrackGeometry({ count: 5, current: 3 });
    expect(dots).toEqual([127, 133, 139, 145]);
    for (const dot of dots) {
      for (const bead of beads) {
        expect(Math.abs(dot - bead.y)).toBeGreaterThanOrEqual(5);
      }
    }
  });

  it("leaves the alerting stage to its rail item's red dot", () => {
    const { beads } = stageTrackGeometry({ alert: 4, count: 5, current: 0 });
    expect(beads.map((bead) => bead.y)).toEqual([50, 84, 118]);
  });
});
