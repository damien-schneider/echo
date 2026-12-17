import { describe, expect, it } from "bun:test";
import {
  INPUT_LEVEL_DOTS,
  pushInputLevel,
  restingInputLevels,
} from "@/features/dictate/record/input-level";

const levelsOf = (samples: { level: number }[]) =>
  samples.map((sample) => sample.level);

describe("the input level dots", () => {
  it("start at rest", () => {
    expect(levelsOf(restingInputLevels())).toEqual(
      Array.from({ length: INPUT_LEVEL_DOTS }, () => 0)
    );
  });

  it("put the newest level first and drop the oldest", () => {
    const once = pushInputLevel(restingInputLevels(), 0.5);
    const twice = pushInputLevel(once, 0.9);
    expect(levelsOf(twice).slice(0, 3)).toEqual([0.9, 0.5, 0]);
    expect(twice).toHaveLength(INPUT_LEVEL_DOTS);
  });

  it("gives every sample its own id so dots keep their identity", () => {
    const samples = pushInputLevel(pushInputLevel(restingInputLevels(), 1), 1);
    expect(new Set(samples.map((sample) => sample.id)).size).toBe(
      INPUT_LEVEL_DOTS
    );
  });
});
