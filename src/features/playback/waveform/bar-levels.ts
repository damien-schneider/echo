// Raises quiet syllables towards the loud ones, so words show and not only the loudest.
const COMPRESSION = 0.6;
// Quieter than this, once compressed, reads as a pause.
const SILENCE = 0.1;

const energyOfBar = (
  loudness: readonly number[],
  bar: number,
  count: number
) => {
  const start = Math.floor((bar * loudness.length) / count);
  const end = Math.max(
    start + 1,
    Math.floor(((bar + 1) * loudness.length) / count)
  );
  const slice = loudness.slice(start, end);
  return Math.sqrt(
    slice.reduce((sum, value) => sum + value * value, 0) / slice.length
  );
};

/** Slice loudness read at any resolution as `count` bar levels 0–1, the loudest at 1; pauses are 0. */
export const barLevels = (loudness: readonly number[], count: number) => {
  if (loudness.length === 0) {
    return Array.from({ length: count }, () => 0);
  }
  const energies = Array.from({ length: count }, (_, bar) =>
    energyOfBar(loudness, bar, count)
  );
  const loudest = Math.max(0, ...energies);
  return energies.map((energy) => {
    const level = loudest > 0 ? (energy / loudest) ** COMPRESSION : 0;
    return level < SILENCE ? 0 : level;
  });
};
