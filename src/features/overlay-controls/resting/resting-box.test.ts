import { describe, expect, it } from "bun:test";
import {
  drawnBoxOf,
  type RestingIsland,
  restsOn,
  sameRestingIsland,
} from "@/features/overlay-controls/resting/resting-box";

const TARGET = { height: 60, width: 320, x: 140, y: 0 };

describe("the box an island rests in", () => {
  it("is reached once every side sits on the target", () => {
    expect(restsOn({ ...TARGET, width: 319.8 }, TARGET)).toBe(true);
  });

  it("is not reached while one side still moves", () => {
    for (const moving of [
      { height: 40 },
      { width: 300 },
      { x: 150 },
      { y: -4 },
    ]) {
      expect(restsOn({ ...TARGET, ...moving }, TARGET)).toBe(false);
    }
  });

  it("is unknown before the content is measured or drawn", () => {
    expect(restsOn(TARGET, null)).toBe(false);
    expect(restsOn(null, TARGET)).toBe(false);
  });

  it("is read from a frame only when the frame holds the whole box", () => {
    expect(drawnBoxOf({ ...TARGET, clipPath: "path()", scale: 1 })).toEqual(
      TARGET
    );
    expect(drawnBoxOf({ height: 60, width: 320, x: 140 })).toBeNull();
  });

  it("is said again when the window moved around a still island", () => {
    const island: RestingIsland = { box: TARGET, origin: { x: 400, y: 0 } };
    expect(sameRestingIsland(island, { ...island, box: { ...TARGET } })).toBe(
      true
    );
    expect(
      sameRestingIsland(island, { ...island, origin: { x: 380, y: 0 } })
    ).toBe(false);
    expect(sameRestingIsland(island, { ...island, box: null })).toBe(false);
  });
});
