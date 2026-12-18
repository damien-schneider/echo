import type {
  ActivityDecoration,
  ActivityVisualState,
} from "@/features/overlay-controls/recording-overlay-state";
import {
  type ActivityContent,
  lineContent,
  progressContent,
} from "@/features/overlay-notification/message/island-activity";
import {
  UPDATE_DOWNLOADING,
  UPDATE_FAILED,
  type UpdateSnapshot,
  updateActionLabel,
  updateStatusText,
} from "@/features/updates/update-status";

export interface UpdateNotice {
  actionLabel: string | null;
  content: ActivityContent;
  decoration: ActivityDecoration;
  isDismissible: boolean;
  text: string;
  visualState: ActivityVisualState;
}

interface UpdateNoticeOptions {
  dismissedVersion: string | null;
  snapshot: UpdateSnapshot;
}

const isRunning = (phase: UpdateSnapshot["phase"]) =>
  phase === "downloading" || phase === "installing";

/// A user-started check answers in its own window; the notch only mentions an installable version.
const hasNothingToOffer = ({
  dismissedVersion,
  snapshot,
}: UpdateNoticeOptions) => {
  if (snapshot.phase === "idle" || snapshot.phase === "checking") {
    return true;
  }
  if (snapshot.version === null) {
    return true;
  }
  return !isRunning(snapshot.phase) && snapshot.version === dismissedVersion;
};

const visualStateFor = (
  snapshot: UpdateSnapshot,
  running: boolean
): ActivityVisualState => {
  if (snapshot.phase === "error") {
    return "error";
  }
  return running ? "processing" : "steady";
};

const contentFor = (snapshot: UpdateSnapshot): ActivityContent => {
  if (snapshot.phase === "downloading") {
    return progressContent(UPDATE_DOWNLOADING, snapshot.progress);
  }
  if (snapshot.phase === "installing") {
    return lineContent("pending", updateStatusText(snapshot));
  }
  if (snapshot.phase === "error") {
    return {
      layout: "notice",
      message: {
        glyph: "warning",
        hint: snapshot.error,
        title: UPDATE_FAILED,
      },
      progress: null,
    };
  }
  return lineContent("notice", updateStatusText(snapshot));
};

export const updateNoticeFor = (
  options: UpdateNoticeOptions
): UpdateNotice | null => {
  if (hasNothingToOffer(options)) {
    return null;
  }
  const { snapshot } = options;
  const running = isRunning(snapshot.phase);
  return {
    actionLabel: updateActionLabel(snapshot),
    content: contentFor(snapshot),
    decoration: running ? "progress" : "none",
    isDismissible: !running,
    text: updateStatusText(snapshot),
    visualState: visualStateFor(snapshot, running),
  };
};
