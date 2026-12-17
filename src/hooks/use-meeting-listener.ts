import { invoke } from "@tauri-apps/api/core";
import { emit, listen } from "@tauri-apps/api/event";
import { useEffect } from "react";
import { toast } from "sonner";
import {
  OPEN_REWRITING_MODEL_LABEL,
  openRewritingModelPage,
} from "@/features/meeting/open-rewriting-model-page";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { MeetingSummaryError } from "@/lib/llm/meeting-summary";
import {
  ActiveMeetingSchema,
  type MeetingAudioWarning,
  type MeetingBatchProgress,
  type MeetingSegment,
  type MeetingStatus,
  type StreamingFinal,
  type StreamingInterim,
} from "@/lib/types";
import { errorMessage } from "@/lib/utils";
import {
  type MeetingActivity,
  refreshMeetings,
  useMeetingStore,
} from "@/stores/meeting-store";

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

interface MeetingRailState {
  activity: MeetingActivity;
  pastCount: number;
}

const meetingRailState = (): MeetingRailState => {
  const { activity, meetings } = store.getState();
  return {
    activity,
    pastCount: meetings.filter((meeting) => meeting.status !== "recording")
      .length,
  };
};

const applyMeetingRailBadges = ({ activity, pastCount }: MeetingRailState) => {
  const { setRailBadge } = useNavigationStore.getState();
  setRailBadge(
    "meetings",
    "live",
    activity === "recording" ? { alert: true } : null
  );
  setRailBadge("meetings", "past", pastCount > 0 ? { count: pastCount } : null);
};

const syncMeetingRailBadges = () => {
  let shown = meetingRailState();
  applyMeetingRailBadges(shown);
  return store.subscribe(() => {
    const next = meetingRailState();
    if (
      next.activity !== shown.activity ||
      next.pastCount !== shown.pastCount
    ) {
      shown = next;
      applyMeetingRailBadges(next);
    }
  });
};

const onStatusChanged = async (status: MeetingStatus) => {
  const applied = store.getState().applyMeetingStatus(status);
  if (status === "error") {
    toast.error(
      "Transcription failed — the recording is kept, try Retranscribe"
    );
  }
  if (status === "partial") {
    toast.warning(
      "Part of the audio could not be transcribed — Retranscribe to retry"
    );
  }
  if (status === "recorded") {
    toast.warning("Meeting saved — its transcript needs the models first", {
      action: {
        label: "Open meeting",
        onClick: () => {
          emit("open-settings-section", "meetings/past");
        },
      },
    });
  }
  await applied;
  followFinishedMeeting(status);
};

const onAudioWarning = ({ source, reason }: MeetingAudioWarning) => {
  if (reason === "write") {
    toast.error(
      "The recording can no longer be saved — free up disk space. Audio up to now is kept."
    );
    return;
  }
  toast.warning(
    source === "system"
      ? "System audio stopped — the meeting keeps recording your microphone"
      : "Microphone stopped delivering audio — check its access and connection"
  );
};

// A meeting can start anywhere — the tray, another window — and the page must show it running.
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
            label: OPEN_REWRITING_MODEL_LABEL,
            onClick: openRewritingModelPage,
          },
        });
        return;
      }
      toast.error(errorMessage(error, "Failed to generate summary"));
    });
};

const listenToMeetingEvents = () =>
  Promise.all([
    listen<MeetingSegment>("meeting-segment-added", (e) =>
      store.getState().addLiveSegment(e.payload)
    ),
    listen<StreamingInterim>("meeting-streaming-interim", (e) =>
      store.getState().applyStreamingInterim(e.payload)
    ),
    listen<StreamingFinal>("meeting-streaming-final", (e) =>
      store.getState().applyStreamingFinal(e.payload)
    ),
    listen<MeetingBatchProgress>("meeting-batch-progress", (e) =>
      store.getState().applyBatchProgress(e.payload)
    ),
    listen<MeetingStatus>("meeting-status-changed", (e) => {
      onStatusChanged(e.payload).catch(() => undefined);
    }),
    listen<unknown>("meeting-active", (e) => onActiveMeeting(e.payload)),
    listen<MeetingAudioWarning>("meeting-audio-warning", (e) =>
      onAudioWarning(e.payload)
    ),
    listen<number>("meeting-summary-generated", (e) => {
      store.getState().applySummaryGenerated(e.payload);
    }),
    listen<number>("meeting-auto-summary-requested", (e) =>
      onAutoSummaryRequested(e.payload)
    ),
  ]);

export function useMeetingListener() {
  useEffect(() => {
    let cancelled = false;
    let unlisten: (() => void)[] = [];
    const stopRailBadges = syncMeetingRailBadges();
    refreshMeetings();

    const release = () => {
      for (const fn of unlisten) {
        fn();
      }
      unlisten = [];
    };

    listenToMeetingEvents().then((fns) => {
      unlisten = fns;
      // Unmounted mid-registration: drop listeners that resolved after teardown.
      if (cancelled) {
        release();
        return;
      }
      // After the listeners: a status event that lands first must not be overwritten.
      adoptActiveMeeting().catch(() => undefined);
    });

    return () => {
      cancelled = true;
      stopRailBadges();
      release();
    };
  }, []);
}
