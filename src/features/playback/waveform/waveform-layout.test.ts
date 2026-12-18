import { describe, expect, it } from "bun:test";
import {
  barLevels,
  waveformLayout,
} from "@/features/playback/waveform/waveform-layout";

describe("waveform layout", () => {
  it("draws the design's 36 strip bars and 64 row bars at the 900 px window", () => {
    expect(waveformLayout(284, "strip").count).toBe(36);
    expect(waveformLayout(508, "row").count).toBe(64);
  });

  it("keeps the bar pitch and fits the count to the width, never stretching bars", () => {
    const narrow = waveformLayout(148, "strip");
    const wide = waveformLayout(678, "strip");
    expect(narrow.pitch).toBe(8);
    expect(wide.pitch).toBe(8);
    expect(narrow.count).toBe(19);
    expect(wide.count).toBe(85);
  });

  it("centres the bars on whole pixels", () => {
    const { count, offset, pitch } = waveformLayout(301.5, "strip");
    expect(Number.isInteger(offset)).toBe(true);
    const right = 301.5 - (offset + count * pitch - 4);
    expect(Math.abs(offset - right)).toBeLessThan(2);
  });

  it("draws nothing before the width is known", () => {
    expect(waveformLayout(0, "row").count).toBe(0);
  });
});

describe("bar levels", () => {
  it("scales the loudest bar to the full height", () => {
    expect(Math.max(...barLevels([0.1, 0.4, 0.2], 3))).toBe(1);
  });

  it("lifts quiet syllables so words read, not only the loudest one", () => {
    const [quiet] = barLevels([0.25, 1], 2);
    expect(quiet).toBeGreaterThan(0.25);
    expect(quiet).toBeCloseTo(0.25 ** 0.6);
  });

  it("turns near-silence into dots", () => {
    expect(barLevels([0.01, 1], 2)).toEqual([0, 1]);
  });

  it("combines finer slices by their energy, so one click doesn't fill a bar", () => {
    const [clicky, sustained] = barLevels([1, 0, 0, 0, 1, 1, 1, 1], 2);
    expect(sustained).toBe(1);
    expect(clicky).toBeCloseTo(0.5 ** 0.6);
  });

  it("stretches short loudness lists over more bars", () => {
    expect(barLevels([0.5, 1], 4)).toEqual([0.5 ** 0.6, 0.5 ** 0.6, 1, 1]);
  });

  it("draws nothing but dots without loudness", () => {
    expect(barLevels([], 3)).toEqual([0, 0, 0]);
    expect(barLevels([0, 0], 2)).toEqual([0, 0]);
  });
});
