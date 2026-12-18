import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@/components/ui/dot-icon";
import { usePresence } from "@/features/controls/presence";
import { DaySection } from "@/features/entry-list/day-section";
import { LoadingEntries } from "@/features/entry-list/loading-entries";
import { CouldntLoad } from "@/features/load-states/couldnt-load";
import { MeetingDetail } from "@/features/meetings/detail/meeting-detail";
import { groupMeetingsByDay } from "@/features/meetings/lib/meeting-format";
import {
  MeetingEntry,
  type TranscribeControl,
} from "@/features/meetings/past/meeting-entry";
import { useTranscribeMeeting } from "@/features/meetings/shared/use-transcribe-meeting";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { StatusPanel } from "@/features/settings/status-panel";
import { thisDevice } from "@/lib/os";
import type { Meeting } from "@/lib/types";
import {
  pastPageView,
  retryMeetings,
  useMeetingStore,
} from "@/stores/meeting-store";

interface MeetingDayProps {
  meetings: Meeting[];
  title: string;
  transcription: TranscribeControl;
}

/** One day's meetings; a deleted one closes up instead of the rest jumping. */
const MeetingDay = ({ meetings, title, transcription }: MeetingDayProps) => {
  const rows = usePresence(meetings, (meeting) => String(meeting.id));
  return (
    <DaySection title={title}>
      {rows.map(({ item, key, phase }) => (
        <MeetingEntry
          key={key}
          meeting={item}
          phase={phase}
          transcription={transcription}
        />
      ))}
    </DaySection>
  );
};

const MeetingDays = ({ meetings }: { meetings: Meeting[] }) => {
  const transcription = useTranscribeMeeting();
  const groups = groupMeetingsByDay(meetings, new Date());
  return (
    <div className="flex flex-col gap-9">
      {groups.map((group) => (
        <MeetingDay
          key={group.key}
          meetings={group.items}
          title={group.label}
          transcription={transcription}
        />
      ))}
    </div>
  );
};

const PastList = () => {
  const meetings = useMeetingStore((s) => s.meetings);
  const openPage = useNavigationStore((s) => s.openPage);
  if (meetings.status === "error") {
    return (
      <CouldntLoad
        description={`Your recordings are still on ${thisDevice()}. Try again in a moment.`}
        detail={meetings.detail}
        onRetry={retryMeetings}
        subject="your meetings"
      />
    );
  }
  if (meetings.status === "loading") {
    return <LoadingEntries label="Loading your meetings…" />;
  }
  if (meetings.data.length === 0) {
    return (
      <StatusPanel
        actions={
          <Button
            onClick={() => openPage("meetings", "live")}
            size="md"
            variant="ghost"
          >
            <DotIcon name="microphone" />
            Start a meeting
          </Button>
        }
        description="Meetings you record show up here, with their transcript and summary."
        role="status"
        title="No meetings yet"
        visual={<DotIcon className="text-e-fg-1" name="people" size={22} />}
      />
    );
  }
  return <MeetingDays meetings={meetings.data} />;
};

export const PastPage = () => {
  const view = useMeetingStore(pastPageView);
  return view === "detail" ? <MeetingDetail /> : <PastList />;
};
