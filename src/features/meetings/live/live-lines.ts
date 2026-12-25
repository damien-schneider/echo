import { speakerNamer } from "@/features/meetings/lib/speakers";
import type { MeetingSegment } from "@/lib/types";
import type { InterimSegmentState } from "@/stores/meeting-store";

export interface LiveLine {
  key: string;
  live: boolean;
  speaker: string;
  startMs: number;
  text: string;
}

interface LiveLineSources {
  interims: readonly (InterimSegmentState | null)[];
  segments: readonly MeetingSegment[];
}

const LIVE_LABEL = { mic: "Speaker", system: "Guest" } as const;

const interimSegment = (interim: InterimSegmentState): MeetingSegment => ({
  audio_source: interim.source,
  confidence: null,
  end_ms: interim.segmentStartMs,
  id: -1,
  meeting_id: 0,
  speaker_label: LIVE_LABEL[interim.source],
  start_ms: interim.segmentStartMs,
  text: [interim.committedText, interim.tentativeText]
    .filter((part) => part !== "")
    .join(" "),
});

// By source and start: a line heard live keeps its key once final, so it stays put instead of being replaced.
const uniqueKeys = (segments: readonly MeetingSegment[]) => {
  const seen = new Map<string, number>();
  return segments.map((segment) => {
    const key = `${segment.audio_source}-${segment.start_ms}`;
    const repeats = seen.get(key) ?? 0;
    seen.set(key, repeats + 1);
    return repeats === 0 ? key : `${key}-${repeats}`;
  });
};

/** Finished lines plus the ones still being heard, in speaking order. */
export const liveLines = ({ interims, segments }: LiveLineSources) => {
  const heard = interims
    .filter((interim): interim is InterimSegmentState => interim !== null)
    .map(interimSegment)
    .filter((segment) => segment.text !== "");
  const all = [...segments, ...heard].sort((a, b) => a.start_ms - b.start_ms);
  const name = speakerNamer(all);
  const keys = uniqueKeys(all);
  return all.map(
    (segment, index): LiveLine => ({
      key: keys[index] ?? String(index),
      live: segment.id === -1,
      speaker: name(segment),
      startMs: segment.start_ms,
      text: segment.text,
    })
  );
};
