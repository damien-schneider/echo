import { toast } from "sonner";
import { create } from "zustand";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { errorMessage } from "@/lib/utils";
import { useMeetingStore } from "@/stores/meeting-store";

interface PlaybackRequestStore {
  /** Meeting whose player should start as soon as it opens. */
  meetingId: number | null;
  settle: () => void;
}

export const usePlaybackRequestStore = create<PlaybackRequestStore>()(
  (set) => ({
    meetingId: null,
    settle: () => set({ meetingId: null }),
  })
);

interface OpenMeetingOptions {
  play?: boolean;
}

/** Shows a past meeting on Past, optionally playing it from the start. */
export const openMeeting = (
  meetingId: number,
  { play = false }: OpenMeetingOptions = {}
) => {
  usePlaybackRequestStore.setState({ meetingId: play ? meetingId : null });
  useNavigationStore.getState().openPage("meetings", "past");
  useMeetingStore
    .getState()
    .selectMeeting(meetingId)
    .catch((error: unknown) => {
      toast.error(errorMessage(error, "Couldn't open the meeting — try again"));
    });
};
