import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import { flushSync } from "react-dom";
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
import { meetingEntryId } from "@/features/meetings/past/meeting-entry";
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

function TranscribeAction({ meeting }: { meeting: Meeting }) {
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
}

const MEETING_BACK_ID = "meeting-detail-back";

/** Where the detail starts: scrolled into view and focused, as a page change would be. */
export const focusMeetingHead = () => {
  const back = document.getElementById(MEETING_BACK_ID);
  back?.focus({ preventScroll: true });
  back?.scrollIntoView({ block: "nearest" });
};

// The list renders in this same task, so the row the meeting was opened from can take focus back.
const backToList = (meetingId: number) => {
  flushSync(() => useMeetingStore.getState().unselectMeeting());
  const row = document.getElementById(meetingEntryId(meetingId));
  row?.focus({ preventScroll: true });
  row?.scrollIntoView({ block: "nearest" });
};

export function DetailHead({ audioSrc, meeting, speakers }: DetailHeadProps) {
  const date = meetingDate(meeting);
  return (
    <div className="flex flex-col gap-3 px-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          aria-label="Back to past meetings"
          iconOnly
          id={MEETING_BACK_ID}
          onClick={() => backToList(meeting.id)}
          size="md"
          variant="ghost"
        >
          <DotIcon className="rotate-180" name="chevron-right" />
        </Button>
        <div className="flex min-w-0 grow basis-80 flex-col gap-[5px]">
          <h2 className="type-heading truncate text-e-fg-1">{meeting.title}</h2>
          <MetaLine
            lead={dayLabel(date, new Date())}
            parts={[
              clockTime(date),
              formatLength(meeting.duration_ms),
              speakers > 0 ? speakersText(speakers) : null,
            ]}
          />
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
}
