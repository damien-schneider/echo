import { Button } from "@ctrl-ui/react/ui/button";
import { toast } from "sonner";
import { MeetingDetail } from "@/features/meetings/detail/meeting-detail";
import { groupMeetingsByDay } from "@/features/meetings/lib/meeting-format";
import { MeetingEntry } from "@/features/meetings/past/meeting-entry";
import { PageNotice } from "@/features/meetings/shared/page-notice";
import { useTranscribeMeeting } from "@/features/meetings/shared/use-transcribe-meeting";
import { useNavigationStore } from "@/features/navigation/navigation-store";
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
  const groups = groupMeetingsByDay(meetings, { now: new Date() });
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
        {group.meetings.map((meeting) => (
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
      <PageNotice
        action={
          <Button onClick={retryLoad} size="md" variant="surface">
            Try again
          </Button>
        }
        title="Couldn't load your meetings"
      >
        Your recordings are still on disk. Try again in a moment.
      </PageNotice>
    );
  }
  if (load === "loading") {
    return <PageNotice title="Loading meetings…" />;
  }
  if (count === 0) {
    return (
      <PageNotice
        action={
          <Button
            onClick={() => openPage("meetings", "live")}
            size="md"
            variant="solid"
          >
            Start a meeting
          </Button>
        }
        title="No meetings yet"
      >
        Meetings you record show up here, with their transcript and summary.
      </PageNotice>
    );
  }
  return <MeetingDays />;
};

export const PastPage = () => {
  const view = useMeetingStore(pastPageView);
  return view === "detail" ? <MeetingDetail /> : <PastList />;
};
