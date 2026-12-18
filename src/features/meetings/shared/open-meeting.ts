import { toast } from "sonner";
import { meetingRecordingSrc } from "@/features/meetings/shared/meeting-recording";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import {
  meetingSourceId,
  usePlaybackStore,
} from "@/features/playback/playback-store";
import { reportFailure } from "@/lib/async/report-failure";
import { useMeetingStore } from "@/stores/meeting-store";

const playMeeting = async (meetingId: number) => {
  const src = await meetingRecordingSrc(meetingId);
  if (src === null) {
    toast.error("This meeting’s audio wasn’t kept.");
    return;
  }
  await usePlaybackStore
    .getState()
    .playFrom({ id: meetingSourceId(meetingId), src }, 0);
};

interface OpenMeetingOptions {
  play?: boolean;
}

/** Shows a past meeting on Past, optionally playing it from the start. */
export const openMeeting = (
  meetingId: number,
  { play = false }: OpenMeetingOptions = {}
) => {
  useNavigationStore.getState().openPage("meetings", "past");
  useMeetingStore
    .getState()
    .selectMeeting(meetingId)
    .catch((error: unknown) => reportFailure("open the meeting", error));
  if (play) {
    playMeeting(meetingId).catch((error: unknown) =>
      reportFailure("play this recording", error)
    );
  }
};
