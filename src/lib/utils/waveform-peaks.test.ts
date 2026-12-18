import { describe, expect, it } from "bun:test";
import { waveformPeaks } from "@/lib/utils/waveform-peaks";

describe("waveform peaks", () => {
  it("reads each slice's loudness as its RMS, not its loudest sample", () => {
    const samples = new Float32Array([0.6, -0.8, 0.1, 0.1, 0, 0, 0.5, -0.5]);

    const peaks = waveformPeaks(samples, 4);

    expect(peaks[0]).toBeCloseTo(Math.sqrt((0.36 + 0.64) / 2));
    expect(peaks[1]).toBeCloseTo(0.1);
    expect(peaks[2]).toBe(0);
    expect(peaks[3]).toBeCloseTo(0.5);
  });

  it("weighs a click less than a sustained sound of the same peak", () => {
    const click = new Float32Array([1, 0, 0, 0]);
    const vowel = new Float32Array([1, -1, 1, -1]);

    expect(waveformPeaks(click, 1)[0]).toBeLessThan(
      waveformPeaks(vowel, 1)[0] ?? 0
    );
  });

  it("gives as many slices as asked even for a very short clip", () => {
    expect(waveformPeaks(new Float32Array([0.5, 1]), 4)).toHaveLength(4);
  });

  it("leaves silence at zero", () => {
    expect(waveformPeaks(new Float32Array(16), 4)).toEqual([0, 0, 0, 0]);
  });
});
