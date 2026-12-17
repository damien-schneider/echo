import { describe, expect, test } from "bun:test";
import {
  arcCurve,
  type EdgeCircle,
  type EdgePoint,
  pointOnCircle,
} from "@/features/overlay-controls/motion/silhouette-geometry";

const distance = (from: EdgePoint, to: EdgePoint) =>
  Math.hypot(to.along - from.along, to.depth - from.depth);

const CORNER: EdgeCircle = { center: { along: 64, depth: 20 }, radius: 18 };

describe("silhouette geometry", () => {
  // one cubic per arc must still read as a circle at the sweeps the dock uses
  test("an arc stays within a tenth of a pixel of its circle", () => {
    const from = Math.PI;
    const to = Math.PI * 1.8;
    const start = pointOnCircle(CORNER, from);
    const [first, second, end] = arcCurve(CORNER, from, to);
    const middle = {
      along: (start.along + 3 * first.along + 3 * second.along + end.along) / 8,
      depth: (start.depth + 3 * first.depth + 3 * second.depth + end.depth) / 8,
    };
    expect(distance(end, pointOnCircle(CORNER, to))).toBeCloseTo(0, 9);
    expect(
      Math.abs(distance(middle, CORNER.center) - CORNER.radius)
    ).toBeLessThan(0.1);
  });
});
