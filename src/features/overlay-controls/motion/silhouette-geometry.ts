/// Edge space: `along` runs the anchored screen edge, `depth` grows away from it.
export interface EdgePoint {
  along: number;
  depth: number;
}

export interface EdgeCircle {
  center: EdgePoint;
  radius: number;
}

export type EdgeCurve = readonly [EdgePoint, EdgePoint, EdgePoint];

export const pointOnCircle = (
  circle: EdgeCircle,
  angle: number
): EdgePoint => ({
  along: circle.center.along + circle.radius * Math.cos(angle),
  depth: circle.center.depth + circle.radius * Math.sin(angle),
});

// one cubic per arc: sweeps stay under ~150°, where the radial error is a fraction of a pixel
export const arcCurve = (
  circle: EdgeCircle,
  from: number,
  to: number
): EdgeCurve => {
  const handle = (4 / 3) * Math.tan((to - from) / 4) * circle.radius;
  const start = pointOnCircle(circle, from);
  const end = pointOnCircle(circle, to);
  return [
    {
      along: start.along - handle * Math.sin(from),
      depth: start.depth + handle * Math.cos(from),
    },
    {
      along: end.along + handle * Math.sin(to),
      depth: end.depth - handle * Math.cos(to),
    },
    end,
  ];
};
