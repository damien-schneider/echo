import { describe, expect, it } from "bun:test";
import {
  fractionAcross,
  seekTargetForKey,
} from "@/features/playback/waveform/seek-keys";

const at = { duration: 60, position: 20 };

describe("seek keys", () => {
  it("steps five seconds with the arrows", () => {
    expect(seekTargetForKey("ArrowRight", at)).toBe(25);
    expect(seekTargetForKey("ArrowLeft", at)).toBe(15);
  });

  it("jumps to the start and the end", () => {
    expect(seekTargetForKey("Home", at)).toBe(0);
    expect(seekTargetForKey("End", at)).toBe(60);
  });

  it("stays inside the recording", () => {
    expect(seekTargetForKey("ArrowLeft", { duration: 60, position: 2 })).toBe(
      0
    );
    expect(seekTargetForKey("ArrowRight", { duration: 60, position: 58 })).toBe(
      60
    );
  });

  it("ignores other keys", () => {
    expect(seekTargetForKey("Enter", at)).toBeNull();
  });
});

describe("pointer fraction", () => {
  const box = { left: 100, width: 200 };

  it("reads where the pointer is across the box", () => {
    expect(fractionAcross(150, box)).toBe(0.25);
  });

  it("clamps to the box and survives a box with no width", () => {
    expect(fractionAcross(400, box)).toBe(1);
    expect(fractionAcross(50, { left: 0, width: 0 })).toBe(0);
  });
});
