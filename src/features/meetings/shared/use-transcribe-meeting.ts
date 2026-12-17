import { useState } from "react";
import { toast } from "sonner";
import { useMeetingModels } from "@/features/meeting/use-meeting-models";
import { errorMessage } from "@/lib/utils";
import { useMeetingStore } from "@/stores/meeting-store";

/** Transcribe (or again) a saved meeting, downloading the meeting models first when missing. */
export const useTranscribeMeeting = () => {
  const retranscribeMeeting = useMeetingStore((s) => s.retranscribeMeeting);
  const activity = useMeetingStore((s) => s.activity);
  const models = useMeetingModels();
  const [pendingId, setPendingId] = useState<number | null>(null);

  const transcribe = async (meetingId: number) => {
    if (pendingId !== null) {
      return;
    }
    setPendingId(meetingId);
    try {
      if (models.known && !models.ready) {
        await models.ensure();
      }
      await retranscribeMeeting(meetingId);
    } catch (error) {
      toast.error(
        errorMessage(error, "Couldn't transcribe the meeting — try again")
      );
    } finally {
      setPendingId(null);
    }
  };

  return {
    // One pass at a time: the backend transcribes a single meeting, and a recording owns the live view.
    blocked: activity !== "idle" || pendingId !== null,
    pendingId,
    transcribe: (meetingId: number) => {
      transcribe(meetingId).catch(() => undefined);
    },
  };
};
