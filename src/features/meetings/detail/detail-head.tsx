import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@/components/ui/dot-icon";
import { MetaLine } from "@/features/entry-list/meta-line";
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
import { useTranscribeMeeting } from "@/features/meetings/shared/use-transcribe-meeting";
import type { Meeting } from "@/lib/types";
import { clockTime, dayLabel } from "@/lib/utils/time-format";
import { useMeetingStore } from "@/stores/meeting-store";

const metaParts = (meeting: Meeting, speakers: number) => {
  const date = meetingDate(meeting);
  return [
    dayLabel(date, new Date()),
    clockTime(date),
    formatLength(meeting.duration_ms),
    speakers > 0
      ? `${speakers} ${speakers === 1 ? "speaker" : "speakers"}`
      : null,
  ];
};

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
        subject={meeting.title}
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
        <div className="flex min-w-0 grow basis-80 flex-col gap-[5px]">
          <h2 className="truncate font-semibold text-[20px] text-e-fg-1 tracking-[-0.3px]">
            {meeting.title}
          </h2>
          <MetaLine parts={metaParts(meeting, speakers)} variant="caption" />
        </div>
        <div className="ml-auto flex items-center gap-2">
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
