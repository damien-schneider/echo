import { ConfirmButton } from "@/features/controls/confirm-button";
import { IconAction } from "@/features/controls/icon-action";
import type { PresencePhase } from "@/features/controls/presence";
import { RowButton } from "@/features/controls/row-button";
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
import { PlayCapsule } from "@/features/playback/play-capsule";
import {
  meetingSourceId,
  useSourcePlayback,
} from "@/features/playback/playback-store";
import { reportFailure } from "@/lib/async/report-failure";
import type { Meeting } from "@/lib/types";
import { clockTime, dayLabel } from "@/lib/utils/time-format";
import { useMeetingStore } from "@/stores/meeting-store";

export interface TranscribeControl {
  blocked: boolean;
  pendingId: number | null;
  transcribe: (meetingId: number) => void;
}

const RecordingMark = () => (
  <span className="flex h-7 items-center gap-1.5 px-2.5 font-mono text-[11px] text-e-rec-text">
    <span className="size-1.5 rounded-full bg-e-rec shadow-[0_0_8px_var(--e-rec-glow)]" />
    REC
  </span>
);

const MeetingLead = ({ meeting }: { meeting: Meeting }) => {
  const playback = useSourcePlayback(meetingSourceId(meeting.id));
  if (meeting.status === "recording") {
    return <RecordingMark />;
  }
  return (
    <PlayCapsule
      label={`Play ${meeting.title}`}
      onClick={() => openMeeting(meeting.id, { play: true })}
      playing={playback.playing}
      seconds={(meeting.duration_ms ?? 0) / 1000}
    />
  );
};

const EntryActions = ({ meeting }: { meeting: Meeting }) => {
  const deleteMeeting = useMeetingStore((s) => s.deleteMeeting);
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
};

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

/** One meeting in a list: play pill, title, when and how long, row actions. */
export const MeetingEntry = ({
  dated = false,
  meeting,
  phase,
  transcription,
}: MeetingEntryProps) => {
  const { status } = meeting;
  const date = meetingDate(meeting);
  const busy = status === "recording" || status === "processing";
  return (
    <ListRow
      actions={busy ? null : <EntryActions meeting={meeting} />}
      label={meeting.title}
      lead={<MeetingLead meeting={meeting} />}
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
      <RowButton
        className="flex flex-col gap-[7px] rounded-lg"
        onClick={() => openEntry(meeting)}
      >
        <span className="font-medium text-[14.5px] text-e-fg-1">
          {meeting.title}
        </span>
        <MetaLine
          lead={dated ? dayLabel(date, new Date()) : clockTime(date)}
          parts={[
            dated ? clockTime(date) : null,
            formatLength(meeting.duration_ms),
          ]}
        />
      </RowButton>
      {status === "processing" ? <BatchProgressLine meeting={meeting} /> : null}
      {needsTranscript(status) ? <StatusNote status={status} /> : null}
    </ListRow>
  );
};
