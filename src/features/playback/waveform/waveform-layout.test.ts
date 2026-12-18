import { describe, expect, it } from "bun:test";
import {
  resampleLevels,
  waveformLayout,
} from "@/features/playback/waveform/waveform-layout";

describe("waveform layout", () => {
  it("fits as many bars as the width allows, up to the maximum", () => {
    expect(waveformLayout(300, 72).count).toBe(55);
    expect(waveformLayout(1000, 72).count).toBe(72);
  });

  it("fills the width exactly with bars and 3 px gaps", () => {
    const { barWidth, count } = waveformLayout(1000, 72);
    expect(barWidth * count + 3 * (count - 1)).toBeCloseTo(1000);
  });

  it("keeps at least 8 bars, never thinner than 1.5 px", () => {
    expect(waveformLayout(20, 72)).toEqual({ barWidth: 1.5, count: 8 });
  });
});

describe("resampled levels", () => {
  it("keeps the loudest peak of each slice", () => {
    expect(resampleLevels([0.2, 1, 0.4, 0.5, 0.9, 0.1], 3)).toEqual([
      1, 0.5, 0.9,
    ]);
  });

  it("turns near-silence into dots", () => {
    expect(resampleLevels([0.02, 0.5], 2)).toEqual([0, 0.5]);
  });

  it("stretches short peak lists over more bars", () => {
    expect(resampleLevels([0.3, 0.8], 4)).toEqual([0.3, 0.3, 0.8, 0.8]);
  });

  it("draws nothing but dots without peaks", () => {
    expect(resampleLevels([], 3)).toEqual([0, 0, 0]);
  });
});
