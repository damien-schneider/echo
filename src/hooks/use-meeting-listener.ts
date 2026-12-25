import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { useEffect } from "react";
import { toast } from "sonner";
import { openMeeting } from "@/features/meetings/shared/open-meeting";
import {
  OPEN_LANGUAGE_MODEL_LABEL,
  openLanguageModelPage,
} from "@/features/models/language-model-link";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { reportFailure } from "@/lib/async/report-failure";
import { MeetingSummaryError } from "@/lib/llm/meeting-summary";
import { listenCancellable, listenParsed } from "@/lib/tauri-listener";
import {
  ActiveMeetingSchema,
  type MeetingAudioWarning,
  MeetingAudioWarningSchema,
  MeetingBatchProgressSchema,
  MeetingIdSchema,
  MeetingSegmentSchema,
  type MeetingStatus,
  MeetingStatusSchema,
  StreamingFinalSchema,
  StreamingInterimSchema,
} from "@/lib/types";
import { refreshMeetings, useMeetingStore } from "@/stores/meeting-store";

const store = useMeetingStore;

const FINISHED_STATUSES = new Set<MeetingStatus>([
  "complete",
  "partial",
  "error",
  "recorded",
]);

// Someone watching the live page sees where the meeting went once it is transcribed.
const followFinishedMeeting = (status: MeetingStatus) => {
  const navigation = useNavigationStore.getState();
  if (
    FINISHED_STATUSES.has(status) &&
    navigation.tab === "meetings" &&
    navigation.pages.meetings === "live"
  ) {
    navigation.openPage("meetings", "past");
  }
};

const showMeeting = (meetingId: number | null) => {
  if (meetingId === null) {
    useNavigationStore.getState().openPage("meetings", "past");
    return;
  }
  openMeeting(meetingId);
};

const onStatusChanged = async (status: MeetingStatus) => {
  const meetingId = store.getState().currentMeetingId;
  const applied = store.getState().applyMeetingStatus(status);
  if (status === "error") {
    toast.error(
      "Couldn’t transcribe the meeting. The recording is saved; choose Retranscribe."
    );
  }
  if (status === "partial") {
    toast.warning(
      "Part of the audio couldn’t be transcribed. Choose Retranscribe to try again."
    );
  }
  if (status === "recorded") {
    toast.warning("Meeting saved. Its transcript needs the meeting models.", {
      action: { label: "Open meeting", onClick: () => showMeeting(meetingId) },
    });
  }
  await applied;
  followFinishedMeeting(status);
};

const onAudioWarning = ({ source, reason }: MeetingAudioWarning) => {
  if (reason === "write") {
    toast.error(
      "The recording can’t be saved anymore. Free up disk space; the audio up to now is saved."
    );
    return;
  }
  toast.warning(
    source === "system"
      ? "Call audio stopped. Echo keeps recording your microphone."
      : "The microphone stopped sending audio. Check its access and connection."
  );
};

// A meeting can start anywhere (the tray, another window) and the page must show it running.
const onActiveMeeting = (payload: unknown) => {
  const parsed = ActiveMeetingSchema.nullable().safeParse(payload);
  // The end of a meeting arrives as its status, with the transcript that comes with it.
  if (parsed.success && parsed.data !== null) {
    store.getState().applyActiveMeeting(parsed.data);
  }
};

// The meeting this window opened into: everything after it arrives as an event.
const adoptActiveMeeting = async () => {
  const payload = await invoke<unknown>("get_active_meeting");
  if (store.getState().activity === "idle") {
    onActiveMeeting(payload);
  }
};

const onAutoSummaryRequested = (meetingId: number) => {
  store
    .getState()
    .generateSummary(meetingId)
    .catch((error: unknown) => {
      if (error instanceof MeetingSummaryError) {
        toast.error(error.message, {
          action: {
            label: OPEN_LANGUAGE_MODEL_LABEL,
            onClick: openLanguageModelPage,
          },
        });
        return;
      }
      reportFailure("write the summary", error);
    });
};

const listenToMeetingEvents = () =>
  Promise.all([
    listenParsed("meeting-segment-added", MeetingSegmentSchema, (segment) =>
      store.getState().addLiveSegment(segment)
    ),
    listenParsed("meeting-streaming-interim", StreamingInterimSchema, (event) =>
      store.getState().applyStreamingInterim(event)
    ),
    listenParsed("meeting-streaming-final", StreamingFinalSchema, (event) =>
      store.getState().applyStreamingFinal(event)
    ),
    listenParsed(
      "meeting-batch-progress",
      MeetingBatchProgressSchema,
      (event) => store.getState().applyBatchProgress(event)
    ),
    listenParsed("meeting-status-changed", MeetingStatusSchema, (status) => {
      onStatusChanged(status).catch(() => undefined);
    }),
    listen<unknown>("meeting-active", (e) => onActiveMeeting(e.payload)),
    listenParsed(
      "meeting-audio-warning",
      MeetingAudioWarningSchema,
      (warning) => onAudioWarning(warning)
    ),
    listenParsed("meeting-summary-generated", MeetingIdSchema, (meetingId) => {
      store.getState().applySummaryGenerated(meetingId);
    }),
    listenParsed(
      "meeting-auto-summary-requested",
      MeetingIdSchema,
      (meetingId) => onAutoSummaryRequested(meetingId)
    ),
  ]);

export function useMeetingListener() {
  useEffect(() => {
    refreshMeetings();
    return listenCancellable(async () => {
      const stops = await listenToMeetingEvents();
      // After the listeners: a status event that lands first must not be overwritten.
      adoptActiveMeeting().catch(() => undefined);
      return () => {
        for (const stop of stops) {
          stop();
        }
      };
    });
  }, []);
}
