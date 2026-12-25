import { describe, expect, test } from "bun:test";
import {
  DOCK_OUTLINE,
  dockSilhouettePath,
  residentOutline,
} from "@/features/overlay-controls/motion/dock-silhouette";
import { DOCK_SIZE } from "@/features/overlay-controls/outline/dock-size";
import residentGeometry from "@/features/overlay-controls/outline/resident-geometry.json";

interface PathPoint {
  x: number;
  y: number;
}

const NOT_A_COMMAND = /[^MCLZ]/g;
const SEGMENT_START = /(?=[MCL])/;

const commandsOf = (path: string) => path.replace(NOT_A_COMMAND, "");

const subpathsOf = (path: string) =>
  path
    .slice('path("'.length, -'")'.length)
    .split("Z")
    .map((subpath) => subpath.trim())
    .filter((subpath) => subpath.length > 0);

// on-curve points only: control points may bow past the outline they shape
const pointsOf = (subpath: string): PathPoint[] =>
  subpath.split(SEGMENT_START).map((segment) => {
    const numbers = segment.slice(1).trim().split(" ").map(Number);
    return {
      x: numbers.at(-2) ?? Number.NaN,
      y: numbers.at(-1) ?? Number.NaN,
    };
  });

const outlineOf = (path: string) => pointsOf(subpathsOf(path)[0] ?? "");
const everyPointOf = (path: string) => subpathsOf(path).flatMap(pointsOf);
const pairsOf = (path: string) =>
  outlineOf(path).map(({ x, y }) => `${x},${y}`);

const RESTING = residentOutline(
  { anchor: "top", presentation: "docked" },
  "compact"
);

const SIDE_DOCK = {
  anchor: "right",
  ...DOCK_SIZE.vertical,
  ...DOCK_OUTLINE,
} as const;
const TOP_DOCK = {
  anchor: "top",
  ...DOCK_SIZE.horizontal,
  ...DOCK_OUTLINE,
} as const;
const docked = dockSilhouettePath(SIDE_DOCK);
const lifted = dockSilhouettePath({ ...SIDE_DOCK, isLifted: true });
const toolbar = dockSilhouettePath(TOP_DOCK);
const sliver = dockSilhouettePath({
  anchor: "top",
  height: 8,
  width: 72,
  ...RESTING,
});

describe("resident outline", () => {
  test("a bar hangs off no dock", () => {
    for (const mode of ["compact", "actions", "recording"] as const) {
      expect(
        residentOutline({ anchor: "top", presentation: "bar" }, mode)
      ).toEqual({ corner: 0, shoulder: 0 });
    }
  });

  test("a side dock keeps one outline, resting or open", () => {
    for (const anchor of ["left", "right"] as const) {
      for (const mode of ["compact", "actions"] as const) {
        expect(residentOutline({ anchor, presentation: "docked" }, mode)).toBe(
          DOCK_OUTLINE
        );
      }
    }
  });

  test("a top or bottom dock rests as a sliver and opens into a toolbar", () => {
    for (const anchor of ["top", "bottom"] as const) {
      expect(
        residentOutline({ anchor, presentation: "docked" }, "compact")
      ).toBe(RESTING);
      expect(
        residentOutline({ anchor, presentation: "docked" }, "actions")
      ).toBe(DOCK_OUTLINE);
    }
  });
});

describe("dock silhouette", () => {
  // motion interpolates path to path: a differing command list would snap mid-morph
  test("every state draws the same commands", () => {
    const box = dockSilhouettePath({
      anchor: "top",
      height: 40,
      shoulder: 0,
      width: 116,
    });
    for (const path of [lifted, toolbar, sliver, box]) {
      expect(commandsOf(path)).toBe(commandsOf(docked));
    }
  });

  test("the resting sliver and the opened toolbar flare off their edge, then round away from it", () => {
    expect(pairsOf(sliver)).toEqual(
      expect.arrayContaining(["0,0", "4,4", "8,8", "64,8", "68,4", "72,0"])
    );
    expect(pairsOf(toolbar)).toEqual(
      expect.arrayContaining([
        "0,0",
        "10,10",
        "10,20",
        "30,40",
        "170,40",
        "190,20",
        "190,10",
        "200,0",
      ])
    );
  });

  // moving to another edge turns the dock, it does not restyle it
  test("a side dock is the top dock turned a quarter", () => {
    const turned = outlineOf(toolbar).map(({ x, y }) => ({
      x: SIDE_DOCK.width - y,
      y: x,
    }));
    expect(outlineOf(docked)).toEqual(turned);
  });

  // Rust carries a lifted dock by this point, so the round end has to turn about it
  test("the grip sits at the centre of the dock's rounded end", () => {
    expect(DOCK_OUTLINE.shoulder + DOCK_OUTLINE.corner).toBe(
      residentGeometry.dock.gripAlong
    );
  });

  // a disc is the one shape an edge change cannot show; its middle is where the grip sits
  test("a lifted dock is the same disc round its grip at every edge", () => {
    const discOf = (path: string) => {
      const points = outlineOf(path);
      const xs = points.map((point) => point.x);
      const ys = points.map((point) => point.y);
      return {
        bottom: Math.max(...ys),
        left: Math.min(...xs),
        right: Math.max(...xs),
        top: Math.min(...ys),
      };
    };
    expect(discOf(lifted)).toEqual({ bottom: 50, left: 0, right: 40, top: 10 });
    expect(discOf(dockSilhouettePath({ ...TOP_DOCK, isLifted: true }))).toEqual(
      { bottom: 40, left: 10, right: 50, top: 0 }
    );
  });

  test("the outline never leaves its frame", () => {
    const frames = [
      { height: 200, path: docked, width: 40 },
      { height: 200, path: lifted, width: 40 },
      { height: 40, path: toolbar, width: 200 },
      { height: 8, path: sliver, width: 72 },
    ];
    for (const { height, path, width } of frames) {
      for (const point of everyPointOf(path)) {
        expect(point.x).toBeGreaterThanOrEqual(0);
        expect(point.x).toBeLessThanOrEqual(width);
        expect(point.y).toBeGreaterThanOrEqual(0);
        expect(point.y).toBeLessThanOrEqual(height);
      }
    }
  });

  // the island morphs through sizes far below its resting box — a shoulder must never cross itself
  test("a docked outline never doubles back along its edge", () => {
    const runs = [
      outlineOf(docked).map((point) => point.y),
      outlineOf(toolbar).map((point) => point.x),
      outlineOf(sliver).map((point) => point.x),
      outlineOf(dockSilhouettePath({ ...TOP_DOCK, height: 5, width: 38 })).map(
        (point) => point.x
      ),
    ];
    for (const run of runs) {
      expect(run).toEqual(run.toSorted((first, second) => first - second));
    }
  });

  test("right and bottom anchors mirror left and top", () => {
    const mirrors = [
      { ...SIDE_DOCK, from: "left", to: "right" },
      { ...TOP_DOCK, from: "top", to: "bottom" },
    ] as const;
    for (const { from, to, ...options } of mirrors) {
      const source = everyPointOf(
        dockSilhouettePath({ ...options, anchor: from })
      );
      const mirrored = everyPointOf(
        dockSilhouettePath({ ...options, anchor: to })
      );
      const flip = (point: PathPoint) =>
        to === "right"
          ? { x: options.width - point.x, y: point.y }
          : { x: point.x, y: options.height - point.y };
      expect(mirrored.map(flip)).toEqual(source);
    }
  });

  test("a surface with no shoulder traces its own box", () => {
    const corners = pairsOf(
      dockSilhouettePath({ anchor: "top", height: 40, shoulder: 0, width: 116 })
    );
    expect(new Set(corners)).toEqual(
      new Set(["0,0", "0,40", "116,40", "116,0"])
    );
  });

  test("an unlaid-out surface is left unclipped", () => {
    expect(
      dockSilhouettePath({ anchor: "top", height: 0, shoulder: 10, width: 128 })
    ).toBe("none");
    expect(
      dockSilhouettePath({ anchor: "top", height: 40, shoulder: 10, width: 0 })
    ).toBe("none");
  });
});
