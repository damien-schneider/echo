/** Loudness per bar (RMS), scaled so the loudest bar reads 1. */
export const recordingPeaks = (samples: Float32Array, bars: number) => {
  const size = Math.floor(samples.length / bars);
  if (size === 0) {
    return [];
  }
  const levels = Array.from({ length: bars }, (_, bar) => {
    const window = samples.subarray(bar * size, (bar + 1) * size);
    const energy = window.reduce((sum, sample) => sum + sample * sample, 0);
    return Math.sqrt(energy / size);
  });
  const loudest = Math.max(...levels);
  return loudest === 0
    ? levels.map(() => 0)
    : levels.map((level) => level / loudest);
};

export const formatClock = (seconds: number) => {
  const whole = Number.isFinite(seconds) ? Math.floor(seconds) : 0;
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};
