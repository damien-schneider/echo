export const INPUT_LEVEL_DOTS = 10;

export interface InputLevelSample {
  id: number;
  level: number;
}

export const restingInputLevels = (): InputLevelSample[] =>
  Array.from({ length: INPUT_LEVEL_DOTS }, (_, index) => ({
    id: -index - 1,
    level: 0,
  }));

/** Newest level on the left; the row scrolls right as you speak. */
export const pushInputLevel = (
  samples: readonly InputLevelSample[],
  level: number
): InputLevelSample[] => [
  { id: Math.max(0, ...samples.map((sample) => sample.id)) + 1, level },
  ...samples.slice(0, INPUT_LEVEL_DOTS - 1),
];
