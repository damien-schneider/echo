import { DetailHead } from "@/features/meetings/detail/detail-head";
import { MeetingPlayer } from "@/features/meetings/detail/meeting-player";
import { SummarySection } from "@/features/meetings/detail/summary-section";
import { TranscriptSection } from "@/features/meetings/detail/transcript-section";
import { useMeetingAudio } from "@/features/meetings/detail/use-meeting-audio";
import { speakerCount, speakerLanes } from "@/features/meetings/lib/speakers";
import type { Meeting, MeetingStatus } from "@/lib/types";
import { useMeetingStore } from "@/stores/meeting-store";

const EMPTY_TRANSCRIPT_NOTES = {
  complete: "Nobody spoke in this recording.",
  error: "Transcription failed. The audio is saved, so you can try again.",
  partial: "None of the audio could be transcribed yet.",
  processing: "Transcribing… the lines appear here when it's done.",
  recorded:
    "Not transcribed yet. Transcribe it once the meeting models are in.",
  recording: "This meeting is still recording.",
} as const satisfies Record<MeetingStatus, string>;

const hasTranscript = (status: MeetingStatus) =>
  status === "complete" || status === "partial";

const MeetingDetailView = ({ meeting }: { meeting: Meeting }) => {
  const segments = useMeetingStore((s) => s.selectedSegments);
  const audio = useMeetingAudio(meeting.id, meeting.duration_ms ?? 0);
  return (
    <article aria-label={meeting.title} className="flex flex-col gap-9">
      <DetailHead
        audioSrc={audio.audioProps.src}
        meeting={meeting}
        speakers={speakerCount(segments)}
      />
      <MeetingPlayer audio={audio} lanes={speakerLanes(segments)} />
      {meeting.summary || hasTranscript(meeting.status) ? (
        <SummarySection
          meetingId={meeting.id}
          summary={meeting.summary ?? null}
        />
      ) : null}
      <TranscriptSection
        emptyNote={EMPTY_TRANSCRIPT_NOTES[meeting.status]}
        onPlayFrom={(ms) => audio.seek(ms, true)}
        positionMs={audio.positionMs}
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
