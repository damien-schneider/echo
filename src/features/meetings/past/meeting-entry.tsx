import { Button } from "@ctrl-ui/react/ui/button";
import { toast } from "sonner";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { DotIcon } from "@/components/ui/dot-icon";
import {
  formatLength,
  meetingDate,
} from "@/features/meetings/lib/meeting-format";
import {
  BatchProgressLine,
  needsTranscript,
  StatusNote,
  TranscribeButton,
} from "@/features/meetings/past/entry-status";
import { MetaLine } from "@/features/meetings/shared/meta-line";
import { openMeeting } from "@/features/meetings/shared/open-meeting";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import type { Meeting } from "@/lib/types";
import { errorMessage } from "@/lib/utils";
import { clockTime, formatClock } from "@/lib/utils/time-format";
import { useMeetingStore } from "@/stores/meeting-store";

export interface TranscribeControl {
  blocked: boolean;
  pendingId: number | null;
  transcribe: (meetingId: number) => void;
}

const PlayCapsule = ({ meeting }: { meeting: Meeting }) => {
  if (meeting.status === "recording") {
    return (
      <span className="flex h-7 items-center gap-1.5 px-2.5 font-mono text-[11px] text-e-rec-text">
        <span className="size-1.5 rounded-full bg-e-rec shadow-[0_0_8px_var(--e-rec-glow)]" />
        REC
      </span>
    );
  }
  return (
    <Button
      aria-label={`Play ${meeting.title}`}
      onClick={() => openMeeting(meeting.id, { play: true })}
      size="sm"
      variant="surface"
    >
      <DotIcon name="play" />
      <span className="font-mono text-[11px] tabular-nums">
        {formatClock((meeting.duration_ms ?? 0) / 1000)}
      </span>
    </Button>
  );
};

const EntryActions = ({ meeting }: { meeting: Meeting }) => {
  const deleteMeeting = useMeetingStore((s) => s.deleteMeeting);
  return (
    <div className="flex items-center gap-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
      <ConfirmButton
        iconOnly
        label={`Delete ${meeting.title}`}
        onConfirm={() =>
          deleteMeeting(meeting.id).catch((error: unknown) => {
            toast.error(
              errorMessage(error, "Couldn't delete the meeting — try again")
            );
          })
        }
      />
      <Button
        aria-label={`Open ${meeting.title}`}
        iconOnly
        onClick={() => openMeeting(meeting.id)}
        size="md"
        variant="ghost"
      >
        <DotIcon name="chevron-right" />
      </Button>
    </div>
  );
};

const openEntry = (meeting: Meeting) => {
  if (meeting.status === "recording") {
    useNavigationStore.getState().openPage("meetings", "live");
    return;
  }
  openMeeting(meeting.id);
};

interface MeetingEntryProps {
  meeting: Meeting;
  transcription: TranscribeControl;
}

export const MeetingEntry = ({ meeting, transcription }: MeetingEntryProps) => {
  const { status } = meeting;
  return (
    <article
      aria-label={meeting.title}
      className="group flex items-start gap-3.5 px-6 py-3.5"
    >
      <div className="w-18 shrink-0">
        <PlayCapsule meeting={meeting} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-[7px]">
        <button
          className="flex flex-col gap-[7px] text-left outline-none focus-visible:underline"
          onClick={() => openEntry(meeting)}
          type="button"
        >
          <span className="font-medium text-[14.5px] text-e-fg-1">
            {meeting.title}
          </span>
          <MetaLine
            lead={clockTime(meetingDate(meeting))}
            parts={[formatLength(meeting.duration_ms)]}
          />
        </button>
        {status === "processing" ? (
          <BatchProgressLine meeting={meeting} />
        ) : null}
        {needsTranscript(status) ? <StatusNote status={status} /> : null}
      </div>
      {status === "recording" || status === "processing" ? null : (
        <EntryActions meeting={meeting} />
      )}
      {needsTranscript(status) ? (
        <TranscribeButton
          busy={transcription.pendingId === meeting.id}
          disabled={transcription.blocked}
          onTranscribe={() => transcription.transcribe(meeting.id)}
          status={status}
        />
      ) : null}
    </article>
  );
};
