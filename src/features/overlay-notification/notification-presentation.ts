import {
  type ActivityAction,
  type ActivityDecoration,
  type ActivityVisualState,
  activityDecorationFor,
  activityDismissalFor,
  activityVisualStateFor,
  isActiveOverlayState,
  modelStateLabel,
  type NotificationMode,
  notificationModeFor,
  type OverlayEscapeIntent,
  type OverlayRemedy,
  overlayActivityText,
  overlayEscapeIntent,
  PREPARING_LABEL,
} from "@/features/overlay-controls/recording-overlay-state";
import { tellsDownloadFailure } from "@/features/overlay-controls/runtime/overlay-activity-state";
import type { NotificationRequest } from "@/features/overlay-controls/runtime/overlay-windows";
import type { useOverlayEvents } from "@/features/overlay-controls/use-overlay-events";
import type { MeetingNotice } from "@/features/overlay-notification/meeting-notice";
import {
  type ActivityContent,
  activityContentFor,
} from "@/features/overlay-notification/message/island-activity";
import type { NoticeKeys } from "@/features/overlay-notification/message/island-notice";
import type { UpdateNotice } from "@/features/overlay-notification/update-notice";
import type { ModelState } from "@/lib/models/model-state";

interface NotificationPresentation {
  activityAction: ActivityAction | null;
  activityContent: ActivityContent;
  activityDecoration: ActivityDecoration;
  activityDismissal: ReturnType<typeof activityDismissalFor>;
  activityText: string;
  activityVisualState: ActivityVisualState;
  escapeIntent: OverlayEscapeIntent;
  hasActiveOperation: boolean;
  mode: NotificationMode | null;
}

interface NotificationPresentationOptions {
  events: ReturnType<typeof useOverlayEvents>;
  keys: NoticeKeys;
  meetingNotice: MeetingNotice | null;
  modelState: ModelState;
  request: NotificationRequest | null;
  updateNotice: UpdateNotice | null;
}

interface ActivityShape {
  content: ActivityContent;
  decoration: ActivityDecoration;
  text: string;
  visualState: ActivityVisualState;
}

interface ActivityActionOptions {
  isPreparing: boolean;
  isRecording: boolean;
  meeting: MeetingNotice | null;
  notice: UpdateNotice | null;
  remedy: OverlayRemedy | null;
}

const activityActionFor = ({
  isPreparing,
  isRecording,
  meeting,
  notice,
  remedy,
}: ActivityActionOptions): ActivityAction | null => {
  if (isPreparing || isRecording) {
    return {
      face: null,
      intent: "finish_recording",
      isPending: isPreparing,
      title: isPreparing ? PREPARING_LABEL : "Finish recording and transcribe",
    };
  }
  if (remedy !== null) {
    return {
      face: { label: "Download", tone: "lit" },
      intent: remedy,
      isPending: false,
      title: "Download the transcription model",
    };
  }
  if (meeting?.actionLabel) {
    return {
      face: { label: "Stop", tone: "raised" },
      intent: "stop_meeting",
      isPending: false,
      title: "Stop the meeting and transcribe it",
    };
  }
  if (notice?.actionLabel) {
    return {
      face: {
        label: notice.actionLabel,
        tone: notice.actionLabel === "Update" ? "lit" : "raised",
      },
      intent: "install_update",
      isPending: false,
      title: "Install the update and restart Echo",
    };
  }
  return null;
};

const isActivityShown = ({
  events,
  request,
}: Pick<NotificationPresentationOptions, "events" | "request">) => {
  const isFailureBehindSurface =
    request !== null && tellsDownloadFailure(events);
  return events.isVisible && !isFailureBehindSurface;
};

/// A null mode means nothing to say — the window collapses back into the notch.
interface OwnActivityOptions {
  events: NotificationPresentationOptions["events"];
  isVisible: boolean;
  keys: NotificationPresentationOptions["keys"];
  phases: {
    isPolishing: boolean;
    isPreparing: boolean;
    isRecording: boolean;
    isTranscribing: boolean;
  };
  showsDownload: boolean;
  text: string;
}

// What the island says about its own work when no meeting or update notice takes the notch.
const ownActivity = ({
  events,
  isVisible,
  keys,
  phases,
  showsDownload,
  text,
}: OwnActivityOptions): ActivityShape => {
  const hasError = events.eventError !== null;
  return {
    content: activityContentFor({
      activityError: events.eventError,
      download: events.download,
      isVisible,
      keys,
      notice: events.notice,
      state: events.state,
      streamingText: events.streamingText,
      text,
    }),
    decoration: activityDecorationFor({ ...phases, hasError, showsDownload }),
    text,
    visualState: activityVisualStateFor({
      hasError,
      isProcessing:
        phases.isPolishing ||
        phases.isPreparing ||
        phases.isTranscribing ||
        showsDownload,
    }),
  };
};

export const createNotificationPresentation = ({
  events,
  keys,
  meetingNotice,
  modelState,
  request,
  updateNotice,
}: NotificationPresentationOptions): NotificationPresentation => {
  const isVisible = isActivityShown({ events, request });
  const hasActiveOperation = isVisible && isActiveOverlayState(events.state);
  const isPreparing = hasActiveOperation && events.state === "preparing";
  const isRecording = hasActiveOperation && events.state === "recording";
  const isTranscribing = hasActiveOperation && events.state === "transcribing";
  const isPolishing = hasActiveOperation && events.state === "processing";
  const activityError = events.eventError;
  const showsBackgroundDownload = events.download !== null && request === null;
  const hasPassiveActivity =
    (isVisible && !hasActiveOperation) ||
    activityError !== null ||
    showsBackgroundDownload;
  const hasQuietIsland =
    request === null && !(hasActiveOperation || hasPassiveActivity);
  // A running meeting owns the quiet notch; the update is the quietest thing it can say.
  const meeting = hasQuietIsland ? meetingNotice : null;
  const notice = hasQuietIsland && meeting === null ? updateNotice : null;
  const mode = notificationModeFor({
    isShown:
      isVisible || hasPassiveActivity || meeting !== null || notice !== null,
    request,
  });
  const activityText = overlayActivityText({
    activityError,
    download: events.download,
    isVisible,
    modelBadge: modelStateLabel({ modelState, overlayState: events.state }),
    state: events.state,
    streamingText: events.streamingText,
    warningMessage: events.warningMessage,
  });
  const activity: ActivityShape =
    meeting ??
    notice ??
    ownActivity({
      events,
      isVisible,
      keys,
      phases: { isPolishing, isPreparing, isRecording, isTranscribing },
      showsDownload: showsBackgroundDownload,
      text: activityText,
    });

  return {
    activityAction: activityActionFor({
      isPreparing,
      isRecording,
      meeting,
      notice,
      remedy: isVisible ? events.remedy : null,
    }),
    activityContent: activity.content,
    activityDecoration: activity.decoration,
    activityDismissal: activityDismissalFor({
      hasActiveOperation,
      hasMeetingNotice: meeting?.isDismissible ?? false,
      hasPassiveActivity,
      hasUpdateNotice: notice?.isDismissible ?? false,
    }),
    activityText: activity.text,
    activityVisualState: activity.visualState,
    escapeIntent:
      mode === null
        ? "none"
        : overlayEscapeIntent({ hasActiveOperation, mode }),
    hasActiveOperation,
    mode,
  };
};
