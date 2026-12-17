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

/** Finished lines plus the ones still being heard, in speaking order. */
export const liveLines = ({ interims, segments }: LiveLineSources) => {
  const heard = interims
    .filter((interim): interim is InterimSegmentState => interim !== null)
    .map(interimSegment)
    .filter((segment) => segment.text !== "");
  const all = [...segments, ...heard];
  const name = speakerNamer(all);
  return all
    .map(
      (segment): LiveLine => ({
        key: `${segment.audio_source}-${segment.start_ms}-${segment.id}`,
        live: segment.id === -1,
        speaker: name(segment),
        startMs: segment.start_ms,
        text: segment.text,
      })
    )
    .sort((a, b) => a.startMs - b.startMs);
};
