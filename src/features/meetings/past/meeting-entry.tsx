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
import { DotPlayButton } from "@/features/playback/dot-play-button";
import type { Meeting } from "@/lib/types";
import { errorMessage } from "@/lib/utils";
import { clockTime } from "@/lib/utils/time-format";
import { useMeetingStore } from "@/stores/meeting-store";

export interface TranscribeControl {
  blocked: boolean;
  pendingId: number | null;
  transcribe: (meetingId: number) => void;
}

const EntryLead = ({ meeting }: { meeting: Meeting }) => {
  if (meeting.status === "recording") {
    return (
      <span className="flex size-9 items-center justify-center">
        <span className="size-2 rounded-full bg-e-rec shadow-[0_0_8px_var(--e-rec-glow)]" />
      </span>
    );
  }
  return (
    <DotPlayButton
      label={`Play ${meeting.title}`}
      onClick={() => openMeeting(meeting.id, { play: true })}
    />
  );
};

const EntryActions = ({ meeting }: { meeting: Meeting }) => {
  const deleteMeeting = useMeetingStore((s) => s.deleteMeeting);
  return (
    <div className="relative z-1 flex items-center gap-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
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
      className="group hover-fill relative mx-3 flex items-start gap-3.5 rounded-(--radius-panel) px-3 py-3"
    >
      <div className="relative z-1 w-9 shrink-0">
        <EntryLead meeting={meeting} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-[7px]">
        <button
          className="row-target flex flex-col gap-[7px]"
          onClick={() => openEntry(meeting)}
          type="button"
        >
          <span className="font-medium text-[14.5px] text-e-fg-1">
            {meeting.title}
          </span>
          <MetaLine
            lead={clockTime(meetingDate(meeting))}
            parts={[
              status === "recording"
                ? "Recording now"
                : formatLength(meeting.duration_ms),
            ]}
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
        <div className="relative z-1">
          <TranscribeButton
            busy={transcription.pendingId === meeting.id}
            disabled={transcription.blocked}
            onTranscribe={() => transcription.transcribe(meeting.id)}
            status={status}
          />
        </div>
      ) : null}
    </article>
  );
};
