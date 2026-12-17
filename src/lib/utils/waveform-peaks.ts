export const WAVEFORM_BARS = 64;

/** Loudest sample in each of `bars` equal slices, scaled so the loudest bar is 1. */
export const waveformPeaks = (
  samples: Float32Array,
  bars = WAVEFORM_BARS
): number[] => {
  const sliceLength = samples.length / bars;
  const peaks = Array.from({ length: bars }, (_, bar) => {
    const start = Math.floor(bar * sliceLength);
    const end = Math.max(start + 1, Math.floor((bar + 1) * sliceLength));
    let peak = 0;
    for (let index = start; index < end && index < samples.length; index++) {
      peak = Math.max(peak, Math.abs(samples[index] ?? 0));
    }
    return peak;
  });
  const loudest = Math.max(...peaks);
  return loudest > 0 ? peaks.map((peak) => peak / loudest) : peaks;
};

/** Decodes a recording into bar heights; null when the file can't be read. */
export const loadWaveformPeaks = async (
  src: string,
  bars = WAVEFORM_BARS
): Promise<number[] | null> => {
  let context: AudioContext | null = null;
  try {
    context = new AudioContext();
    const response = await fetch(src);
    const audio = await context.decodeAudioData(await response.arrayBuffer());
    return waveformPeaks(audio.getChannelData(0), bars);
  } catch {
    return null;
  } finally {
    context?.close().catch(() => undefined);
  }
};
