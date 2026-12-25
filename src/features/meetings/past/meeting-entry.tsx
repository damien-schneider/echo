import { ConfirmButton } from "@/features/controls/confirm-button";
import { IconAction } from "@/features/controls/icon-action";
import type { PresencePhase } from "@/features/controls/presence";
import { ListRow } from "@/features/entry-list/list-row";
import { MetaLine } from "@/features/entry-list/meta-line";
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
import { openMeeting } from "@/features/meetings/shared/open-meeting";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { DotPlayButton } from "@/features/playback/dots/dot-play-button";
import { reportFailure } from "@/lib/async/report-failure";
import type { Meeting } from "@/lib/types";
import { clockTime, dayLabel } from "@/lib/utils/time-format";
import { useMeetingStore } from "@/stores/meeting-store";

export interface TranscribeControl {
  blocked: boolean;
  pendingId: number | null;
  transcribe: (meetingId: number) => void;
}

const RecordingDot = () => (
  <span className="flex size-9 items-center justify-center">
    <span className="size-2 rounded-full bg-e-rec shadow-[0_0_8px_var(--e-rec-glow)]" />
  </span>
);

const MeetingLead = ({ meeting }: { meeting: Meeting }) =>
  meeting.status === "recording" ? (
    <RecordingDot />
  ) : (
    <DotPlayButton
      label={`Play ${meeting.title}`}
      onClick={() => openMeeting(meeting.id, { play: true })}
    />
  );

function EntryActions({ meeting }: { meeting: Meeting }) {
  const deleteMeeting = useMeetingStore((state) => state.deleteMeeting);
  return (
    <>
      <ConfirmButton
        iconOnly
        label="Delete"
        onConfirm={() =>
          deleteMeeting(meeting.id).catch((error: unknown) =>
            reportFailure("delete the meeting", error)
          )
        }
        subject={meeting.title}
      />
      <IconAction
        glyph="chevron-right"
        label={`Open ${meeting.title}`}
        onClick={() => openMeeting(meeting.id)}
      />
    </>
  );
}

// Under the meta line, a line apart: transcription progress, or why there is no transcript.
function EntryNotes({ meeting }: { meeting: Meeting }) {
  const { status } = meeting;
  if (status === "processing") {
    return (
      <div className="pt-[7px]">
        <BatchProgressLine meeting={meeting} />
      </div>
    );
  }
  return needsTranscript(status) ? (
    <div className="pt-[7px]">
      <StatusNote status={status} />
    </div>
  ) : null;
}

export const meetingEntryId = (meetingId: number) =>
  `meeting-entry-${meetingId}`;

const lengthText = (meeting: Meeting) =>
  meeting.status === "recording"
    ? "Recording now"
    : formatLength(meeting.duration_ms);

const openEntry = (meeting: Meeting) => {
  if (meeting.status === "recording") {
    useNavigationStore.getState().openPage("meetings", "live");
    return;
  }
  openMeeting(meeting.id);
};

interface MeetingEntryProps {
  /** Names the day too, for lists not grouped by day. */
  dated?: boolean;
  meeting: Meeting;
  phase?: PresencePhase;
  transcription: TranscribeControl;
}

export function MeetingEntry({
  dated = false,
  meeting,
  phase,
  transcription,
}: MeetingEntryProps) {
  const { status } = meeting;
  const date = meetingDate(meeting);
  const busy = status === "recording" || status === "processing";
  return (
    <ListRow
      actions={busy ? null : <EntryActions meeting={meeting} />}
      below={<EntryNotes meeting={meeting} />}
      label={meeting.title}
      lead={<MeetingLead meeting={meeting} />}
      meta={
        <MetaLine
          lead={dated ? dayLabel(date, new Date()) : clockTime(date)}
          parts={[dated ? clockTime(date) : null, lengthText(meeting)]}
        />
      }
      onOpen={() => openEntry(meeting)}
      openId={dated ? undefined : meetingEntryId(meeting.id)}
      phase={phase}
      trailing={
        needsTranscript(status) ? (
          <TranscribeButton
            busy={transcription.pendingId === meeting.id}
            disabled={transcription.blocked}
            onTranscribe={() => transcription.transcribe(meeting.id)}
            status={status}
            subject={meeting.title}
          />
        ) : null
      }
    >
      <span className="type-body font-medium text-e-fg-1">{meeting.title}</span>
    </ListRow>
  );
}
