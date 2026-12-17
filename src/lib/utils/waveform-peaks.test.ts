import { describe, expect, it } from "bun:test";
import { waveformPeaks } from "@/lib/utils/waveform-peaks";

describe("waveform peaks", () => {
  it("takes the loudest sample of each slice, scaled to the loudest bar", () => {
    const samples = new Float32Array([0.1, -0.2, 0.4, 0.1, 0, -0.8, 0.2, 0.2]);

    expect(waveformPeaks(samples, 4)).toEqual([0.25, 0.5, 1, 0.25]);
  });

  it("gives as many bars as asked even for a very short clip", () => {
    expect(waveformPeaks(new Float32Array([0.5, 1]), 4)).toHaveLength(4);
  });

  it("leaves silence flat instead of dividing by zero", () => {
    expect(waveformPeaks(new Float32Array(16), 4)).toEqual([0, 0, 0, 0]);
  });
});
