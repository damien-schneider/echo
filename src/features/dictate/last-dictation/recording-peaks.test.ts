import { describe, expect, it } from "bun:test";
import {
  formatClock,
  recordingPeaks,
} from "@/features/dictate/last-dictation/recording-peaks";

describe("recording peaks", () => {
  it("gives one level per bar, the loudest bar at 1", () => {
    const samples = new Float32Array([0, 0, 0.5, -0.5, 0.25, 0.25, 0, 0]);
    expect(recordingPeaks(samples, 4)).toEqual([0, 1, 0.5, 0]);
  });

  it("stays flat for silence instead of dividing by zero", () => {
    expect(recordingPeaks(new Float32Array(6), 3)).toEqual([0, 0, 0]);
  });

  it("returns nothing when there are fewer samples than bars", () => {
    expect(recordingPeaks(new Float32Array(2), 4)).toEqual([]);
  });
});

describe("clock durations", () => {
  it("reads minutes and zero-padded seconds", () => {
    expect(formatClock(6.4)).toBe("0:06");
    expect(formatClock(75)).toBe("1:15");
    expect(formatClock(Number.NaN)).toBe("0:00");
  });
});
