import { DetailHead } from "@/features/meetings/detail/detail-head";
import { MeetingPlayer } from "@/features/meetings/detail/meeting-player";
import { SummarySection } from "@/features/meetings/detail/summary-section";
import { TranscriptSection } from "@/features/meetings/detail/transcript-section";
import { speakerCount, speakerLanes } from "@/features/meetings/lib/speakers";
import { useMeetingRecording } from "@/features/meetings/shared/meeting-recording";
import {
  meetingSourceId,
  usePlaybackStore,
  useSourcePlayback,
  useStopPlaybackOnUnmount,
} from "@/features/playback/playback-store";
import type { Meeting, MeetingStatus } from "@/lib/types";
import { useMeetingStore } from "@/stores/meeting-store";

const EMPTY_TRANSCRIPT_NOTES = {
  complete: "Nobody spoke in this recording.",
  error: "Transcription failed. The audio is saved, so you can try again.",
  partial: "None of the audio could be transcribed yet.",
  processing: "Transcribing… Lines appear here when it’s done.",
  recorded:
    "Not transcribed yet. Transcribe it once the meeting models are in.",
  recording: "This meeting is still recording.",
} as const satisfies Record<MeetingStatus, string>;

const hasTranscript = (status: MeetingStatus) =>
  status === "complete" || status === "partial";

const MeetingDetailView = ({ meeting }: { meeting: Meeting }) => {
  const segments = useMeetingStore((s) => s.selectedSegments);
  const recording = useMeetingRecording(meeting.id);
  const sourceId = meetingSourceId(meeting.id);
  const source =
    recording.status === "ready" && recording.data !== null
      ? { id: sourceId, src: recording.data }
      : null;
  const playback = useSourcePlayback(sourceId);
  const playFrom = usePlaybackStore((s) => s.playFrom);
  useStopPlaybackOnUnmount();
  return (
    <article
      aria-label={meeting.title}
      className="flex starting:translate-y-1 flex-col gap-9 starting:opacity-0 transition-[opacity,translate] duration-(--e-dur-3) ease-(--e-ease-out)"
    >
      <DetailHead
        audioSrc={source?.src}
        meeting={meeting}
        speakers={speakerCount(segments)}
      />
      <MeetingPlayer
        lanes={speakerLanes(segments)}
        length={(meeting.duration_ms ?? 0) / 1000}
        recording={recording}
        source={source}
        sourceId={sourceId}
      />
      {meeting.summary || hasTranscript(meeting.status) ? (
        <SummarySection
          meetingId={meeting.id}
          summary={meeting.summary ?? null}
        />
      ) : null}
      <TranscriptSection
        emptyNote={EMPTY_TRANSCRIPT_NOTES[meeting.status]}
        onPlayFrom={(ms) => {
          if (source) {
            playFrom(source, ms / 1000);
          }
        }}
        positionMs={playback.position * 1000}
        segments={segments}
      />
    </article>
  );
};

export const MeetingDetail = () => {
  const meeting = useMeetingStore((s) => s.selectedMeeting);
  return meeting ? (
    <MeetingDetailView key={meeting.id} meeting={meeting} />
  ) : null;
};
