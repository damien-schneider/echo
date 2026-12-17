import { Button } from "@ctrl-ui/react/ui/button";
import { toast } from "sonner";
import { DotIcon } from "@/components/ui/dot-icon";
import { MeetingDetail } from "@/features/meetings/detail/meeting-detail";
import { groupMeetingsByDay } from "@/features/meetings/lib/meeting-format";
import { MeetingEntry } from "@/features/meetings/past/meeting-entry";
import { useTranscribeMeeting } from "@/features/meetings/shared/use-transcribe-meeting";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { StatusPanel } from "@/features/settings/status-panel";
import { thisDevice } from "@/lib/os";
import { errorMessage } from "@/lib/utils";
import { pastPageView, useMeetingStore } from "@/stores/meeting-store";

const retryLoad = () => {
  useMeetingStore
    .getState()
    .loadMeetings()
    .catch((error: unknown) => {
      toast.error(errorMessage(error, "Couldn't load your meetings"));
    });
};

const MeetingDays = () => {
  const meetings = useMeetingStore((s) => s.meetings);
  const transcription = useTranscribeMeeting();
  const groups = groupMeetingsByDay(meetings, new Date());
  return groups.map((group) => (
    <section
      aria-label={group.label}
      className="flex flex-col gap-3"
      key={group.key}
    >
      <h2 className="px-6 font-medium text-[13.5px] text-e-fg-1">
        {group.label}
      </h2>
      <div className="flex flex-col">
        {group.items.map((meeting) => (
          <MeetingEntry
            key={meeting.id}
            meeting={meeting}
            transcription={transcription}
          />
        ))}
      </div>
    </section>
  ));
};

const PastList = () => {
  const load = useMeetingStore((s) => s.meetingsLoad);
  const count = useMeetingStore((s) => s.meetings.length);
  const openPage = useNavigationStore((s) => s.openPage);
  if (load === "error") {
    return (
      <StatusPanel
        actions={
          <Button onClick={retryLoad} variant="surface">
            <DotIcon name="redo" />
            Try again
          </Button>
        }
        description={`Your recordings are still on ${thisDevice()}. Try again in a moment.`}
        role="alert"
        title="Couldn’t load your meetings"
        visual={<DotIcon className="text-e-fg-1" name="warning" size={22} />}
      />
    );
  }
  if (load === "loading") {
    return <StatusPanel role="status" title="Loading meetings…" />;
  }
  if (count === 0) {
    return (
      <StatusPanel
        actions={
          <Button onClick={() => openPage("meetings", "live")} variant="solid">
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
  return <MeetingDays />;
};

export const PastPage = () => {
  const view = useMeetingStore(pastPageView);
  return view === "detail" ? <MeetingDetail /> : <PastList />;
};
