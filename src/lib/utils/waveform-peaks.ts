/** Loudness of each of `slices` equal slices: RMS, so a sustained vowel outweighs a click of the same peak. */
export const waveformPeaks = (
  samples: Float32Array,
  slices: number
): number[] =>
  Array.from({ length: slices }, (_, slice) => {
    const start = Math.floor((slice * samples.length) / slices);
    const end = Math.min(
      samples.length,
      Math.max(start + 1, Math.floor(((slice + 1) * samples.length) / slices))
    );
    let energy = 0;
    for (let index = start; index < end; index++) {
      const sample = samples[index] ?? 0;
      energy += sample * sample;
    }
    return end > start ? Math.sqrt(energy / (end - start)) : 0;
  });

/** Decodes a recording into slice loudness; null when the file can't be read. */
export const loadWaveformPeaks = async (
  src: string,
  slices: number
): Promise<number[] | null> => {
  let context: AudioContext | null = null;
  try {
    context = new AudioContext();
    const response = await fetch(src);
    if (!response.ok) {
      return null;
    }
    const audio = await context.decodeAudioData(await response.arrayBuffer());
    return waveformPeaks(audio.getChannelData(0), slices);
  } catch {
    return null;
  } finally {
    context?.close().catch(() => undefined);
  }
};
