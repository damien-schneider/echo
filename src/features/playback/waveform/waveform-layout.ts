// The design's bars are 4 px wide, 4 px apart: 36 fill the strip, 64 a row's scrubber, at its 900 px window.
export const WAVEFORM_SIZES = {
  row: { bar: 4, gap: 4, head: true, height: 30 },
  strip: { bar: 4, gap: 4, head: false, height: 24 },
} as const;

export type WaveformSize = keyof typeof WAVEFORM_SIZES;

// Raises quiet syllables towards the loud ones, so words show and not only the loudest.
const COMPRESSION = 0.6;
// Quieter than this, once compressed, reads as a pause: a round dot.
const SILENCE = 0.1;

/** Bars that fit `width` at the size's fixed pitch: how many, and the whole-pixel x of the first, centred. */
export const waveformLayout = (width: number, size: WaveformSize) => {
  const { bar, gap } = WAVEFORM_SIZES[size];
  const pitch = bar + gap;
  const count = Math.max(0, Math.floor((width + gap) / pitch));
  const span = count > 0 ? count * pitch - gap : 0;
  return { count, offset: Math.floor((width - span) / 2), pitch };
};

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
