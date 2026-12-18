import { describe, expect, test } from "bun:test";
import {
  dockSilhouettePath,
  residentOutline,
} from "@/features/overlay-controls/motion/dock-silhouette";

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

const SIDE = residentOutline(
  { anchor: "right", presentation: "docked" },
  "actions"
);
const OPENED = residentOutline(
  { anchor: "top", presentation: "docked" },
  "actions"
);
const RESTING = residentOutline(
  { anchor: "top", presentation: "docked" },
  "compact"
);

const SIDE_DOCK = { anchor: "right", height: 190, width: 48 } as const;
const docked = dockSilhouettePath({ ...SIDE_DOCK, ...SIDE });
const lifted = dockSilhouettePath({ ...SIDE_DOCK, ...SIDE, isLifted: true });
const toolbar = dockSilhouettePath({
  anchor: "top",
  height: 44,
  width: 236,
  ...OPENED,
});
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
          SIDE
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
      ).toBe(OPENED);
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

  // the design's paths: M0 0h72c-2.2 0-4 1.8-4 4…, M0 0h236c-5.5 0-10 4.5-10 10v14c0 11-9 20-20 20…
  test("the resting sliver and the opened toolbar trace the design", () => {
    expect(pairsOf(sliver)).toEqual(
      expect.arrayContaining(["0,0", "4,4", "8,8", "64,8", "68,4", "72,0"])
    );
    expect(pairsOf(toolbar)).toEqual(
      expect.arrayContaining([
        "0,0",
        "10,10",
        "10,24",
        "30,44",
        "206,44",
        "226,24",
        "226,10",
        "236,0",
      ])
    );
  });

  // round far ends: buttons 10 in from every side, so the corner is 14 + 10
  test("a right dock flares off its edge, then rounds its far side by 24", () => {
    expect(pairsOf(docked)).toEqual(
      expect.arrayContaining([
        "48,0",
        "38,10",
        "24,10",
        "0,34",
        "0,156",
        "24,180",
        "38,180",
        "48,190",
      ])
    );
  });

  // the shoulders fold away, they don't turn into extra panel past the end buttons
  test("a lifted island keeps the length it had docked", () => {
    const along = outlineOf(lifted).map((point) => point.y);
    expect(Math.min(...along)).toBe(SIDE.shoulder);
    expect(Math.max(...along)).toBe(SIDE_DOCK.height - SIDE.shoulder);
  });

  test("the outline never leaves its frame", () => {
    const frames = [
      { height: 190, path: docked, width: 48 },
      { height: 190, path: lifted, width: 48 },
      { height: 44, path: toolbar, width: 236 },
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
      outlineOf(
        dockSilhouettePath({ anchor: "top", height: 5, width: 38, ...OPENED })
      ).map((point) => point.x),
    ];
    for (const run of runs) {
      expect(run).toEqual(run.toSorted((first, second) => first - second));
    }
  });

  test("right and bottom anchors mirror left and top", () => {
    const mirrors = [
      { from: "left", height: 190, to: "right", width: 48, ...SIDE },
      { from: "top", height: 44, to: "bottom", width: 236, ...OPENED },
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
