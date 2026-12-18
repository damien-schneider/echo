import { Button } from "@ctrl-ui/react/ui/button";
import { CouldntLoad } from "@/features/load-states/couldnt-load";
import { MeetingEntry } from "@/features/meetings/past/meeting-entry";
import { useTranscribeMeeting } from "@/features/meetings/shared/use-transcribe-meeting";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { SettingsSection } from "@/features/settings/settings-section";
import {
  meetingsOf,
  retryMeetings,
  useMeetingStore,
} from "@/stores/meeting-store";

const PREVIEW_COUNT = 3;

/** The latest finished meetings under New meeting, as the same rows as Past. */
export const PastPreview = () => {
  const load = useMeetingStore((s) => s.meetings);
  const meetings = useMeetingStore(meetingsOf);
  const openPage = useNavigationStore((s) => s.openPage);
  const transcription = useTranscribeMeeting();
  const finished = meetings.filter((meeting) => meeting.status !== "recording");
  if (load.status === "error") {
    return (
      <div className="flex flex-col gap-3">
        <SettingsSection title="Past meetings" />
        <div className="flex px-6">
          <CouldntLoad
            detail={load.detail}
            layout="inline"
            onRetry={retryMeetings}
            subject="your past meetings"
          />
        </div>
      </div>
    );
  }
  if (finished.length === 0) {
    return null;
  }
  return (
    <div className="flex flex-col gap-3">
      <SettingsSection
        action={
          finished.length > PREVIEW_COUNT ? (
            <Button
              onClick={() => openPage("meetings", "past")}
              size="md"
              variant="ghost"
            >
              See all {finished.length}
            </Button>
          ) : null
        }
        title="Past meetings"
      />
      <ul className="flex flex-col">
        {finished.slice(0, PREVIEW_COUNT).map((meeting) => (
          <MeetingEntry
            dated
            key={meeting.id}
            meeting={meeting}
            transcription={transcription}
          />
        ))}
      </ul>
    </div>
  );
};
