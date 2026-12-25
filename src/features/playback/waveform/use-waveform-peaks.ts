import { useEffect, useState } from "react";
import { loadWaveformPeaks } from "@/lib/utils/waveform-peaks";

const CACHED_RECORDINGS = 32;
// Finer than the widest waveform draws; each one combines slices into the bars that fit its width.
const PEAK_RESOLUTION = 320;
const decoded = new Map<string, Promise<number[] | null>>();

const peaksOf = (src: string) => {
  const known = decoded.get(src);
  if (known) {
    return known;
  }
  const peaks = loadWaveformPeaks(src, PEAK_RESOLUTION);
  decoded.set(src, peaks);
  const oldest = decoded.keys().next().value;
  if (decoded.size > CACHED_RECORDINGS && oldest !== undefined) {
    decoded.delete(oldest);
  }
  return peaks;
};

/** Slice loudness of a recording, decoded once per recording; undefined while decoding, null when unreadable. */
export const useWaveformPeaks = (src: string | null) => {
  const [peaks, setPeaks] = useState<{
    levels: number[] | null;
    src: string;
  }>();
  useEffect(() => {
    if (src === null) {
      return;
    }
    let current = true;
    peaksOf(src).then((levels) => {
      if (current) {
        setPeaks({ levels, src });
      }
    });
    return () => {
      current = false;
    };
  }, [src]);
  return peaks && peaks.src === src ? peaks.levels : undefined;
};
