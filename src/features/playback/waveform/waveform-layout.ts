/** Space between bars, in px. */
export const BAR_GAP = 3;
const MIN_BAR_WIDTH = 2.5;
const THINNEST_BAR = 1.5;
const FEWEST_BARS = 8;
// Quieter than this reads as silence: a round dot, not a bar.
const SILENCE = 0.06;

/** How many bars fit `width` px (at most `maxBars`) and how wide each one is. */
export const waveformLayout = (width: number, maxBars: number) => {
  const count = Math.max(
    FEWEST_BARS,
    Math.min(
      Math.round(maxBars),
      Math.floor((width + BAR_GAP) / (MIN_BAR_WIDTH + BAR_GAP))
    )
  );
  const barWidth = Math.max(
    THINNEST_BAR,
    (width - BAR_GAP * (count - 1)) / count
  );
  return { barWidth, count };
};

/** Peaks read at any resolution, as `count` bars: the loudest level in each bar's slice, silence at 0. */
export const resampleLevels = (levels: readonly number[], count: number) =>
  Array.from({ length: count }, (_, bar) => {
    if (levels.length === 0) {
      return 0;
    }
    const start = Math.floor((bar * levels.length) / count);
    const end = Math.max(
      start + 1,
      Math.floor(((bar + 1) * levels.length) / count)
    );
    const loudest = Math.max(...levels.slice(start, end));
    return loudest < SILENCE ? 0 : loudest;
  });
