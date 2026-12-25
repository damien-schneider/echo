import { describe, expect, it } from "bun:test";
import { barLevels } from "@/features/playback/waveform/bar-levels";

describe("bar levels", () => {
  it("scales the loudest bar to the full height", () => {
    expect(Math.max(...barLevels([0.1, 0.4, 0.2], 3))).toBe(1);
  });

  it("lifts quiet syllables so words read, not only the loudest one", () => {
    const [quiet] = barLevels([0.25, 1], 2);
    expect(quiet).toBeGreaterThan(0.25);
    expect(quiet).toBeCloseTo(0.25 ** 0.6);
  });

  it("turns near-silence into a pause", () => {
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

  it("is all pauses without loudness", () => {
    expect(barLevels([], 3)).toEqual([0, 0, 0]);
    expect(barLevels([0, 0], 2)).toEqual([0, 0]);
  });
});
