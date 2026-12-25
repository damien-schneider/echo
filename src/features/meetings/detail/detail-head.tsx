import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@/components/ui/dot-icon";
import { ExportMenu } from "@/features/meetings/detail/export-menu";
import {
  formatLength,
  meetingDate,
} from "@/features/meetings/lib/meeting-format";
import {
  needsTranscript,
  StatusNote,
  TranscribeButton,
} from "@/features/meetings/past/entry-status";
import { MetaLine } from "@/features/meetings/shared/meta-line";
import { useTranscribeMeeting } from "@/features/meetings/shared/use-transcribe-meeting";
import type { Meeting } from "@/lib/types";
import { clockTime, dayLabel } from "@/lib/utils/time-format";
import { useMeetingStore } from "@/stores/meeting-store";

const speakersText = (count: number) =>
  count === 1 ? "1 speaker" : `${count} speakers`;

interface DetailHeadProps {
  audioSrc: string | undefined;
  meeting: Meeting;
  speakers: number;
}

const TranscribeAction = ({ meeting }: { meeting: Meeting }) => {
  const transcription = useTranscribeMeeting();
  const busy = transcription.pendingId === meeting.id;
  const run = () => transcription.transcribe(meeting.id);
  if (meeting.status === "processing") {
    return null;
  }
  if (needsTranscript(meeting.status)) {
    return (
      <TranscribeButton
        busy={busy}
        disabled={transcription.blocked}
        onTranscribe={run}
        status={meeting.status}
      />
    );
  }
  return (
    <Button
      disabled={transcription.blocked}
      onClick={run}
      size="md"
      variant="ghost"
    >
      <DotIcon name="redo" />
      {busy ? "Transcribing…" : "Retranscribe"}
    </Button>
  );
};

export const DetailHead = ({
  audioSrc,
  meeting,
  speakers,
}: DetailHeadProps) => {
  const unselectMeeting = useMeetingStore((s) => s.unselectMeeting);
  const date = meetingDate(meeting);
  return (
    <div className="flex flex-col gap-3 px-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          aria-label="Back to past meetings"
          iconOnly
          onClick={unselectMeeting}
          size="md"
          variant="ghost"
        >
          <DotIcon className="rotate-180" name="chevron-right" />
        </Button>
        <div className="flex min-w-0 flex-1 flex-col gap-[5px]">
          <h2 className="truncate font-semibold text-[20px] text-e-fg-1 tracking-[-0.3px]">
            {meeting.title}
          </h2>
          <MetaLine
            lead={dayLabel(date, new Date())}
            parts={[
              clockTime(date),
              formatLength(meeting.duration_ms),
              speakers > 0 ? speakersText(speakers) : null,
            ]}
          />
        </div>
        <div className="flex items-center gap-2">
          <TranscribeAction meeting={meeting} />
          <ExportMenu
            audioSrc={audioSrc}
            meetingId={meeting.id}
            meetingTitle={meeting.title}
          />
        </div>
      </div>
      {needsTranscript(meeting.status) ? (
        <div className="pl-12">
          <StatusNote status={meeting.status} />
        </div>
      ) : null}
    </div>
  );
};
