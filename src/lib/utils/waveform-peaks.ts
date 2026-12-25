/** Enough detail for the widest window; narrower waveforms keep the loudest of several slices. */
const WAVEFORM_SLICES = 256;

/** Loudest sample in each of `slices` equal parts, scaled so the loudest is 1. */
export const waveformPeaks = (
  samples: ArrayLike<number>,
  slices: number
): number[] => {
  const sliceLength = samples.length / slices;
  const peaks = Array.from({ length: slices }, (_, slice) => {
    const start = Math.floor(slice * sliceLength);
    const end = Math.max(start + 1, Math.floor((slice + 1) * sliceLength));
    let peak = 0;
    for (let index = start; index < end && index < samples.length; index++) {
      peak = Math.max(peak, Math.abs(samples[index] ?? 0));
    }
    return peak;
  });
  const loudest = Math.max(...peaks);
  return loudest > 0 ? peaks.map((peak) => peak / loudest) : peaks;
};

/** Decodes a recording into loudness levels; null when the file can't be read. */
export const loadWaveformPeaks = async (
  src: string
): Promise<number[] | null> => {
  let context: AudioContext | null = null;
  try {
    context = new AudioContext();
    const response = await fetch(src);
    const audio = await context.decodeAudioData(await response.arrayBuffer());
    return waveformPeaks(audio.getChannelData(0), WAVEFORM_SLICES);
  } catch {
    return null;
  } finally {
    context?.close().catch(() => undefined);
  }
};
