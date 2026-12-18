import { describe, expect, it } from "bun:test";
import {
  initialOverlayActivity,
  type OverlayActivityEvent,
  reduceOverlayActivity,
} from "@/features/overlay-controls/runtime/overlay-activity-state";
import {
  events,
  meetingNotice,
  noticeKeys,
} from "@/features/overlay-notification/message/presentation-fixtures";
import { createNotificationPresentation } from "@/features/overlay-notification/notification-presentation";
import { DOWNLOAD_FAILED } from "@/lib/copy";

describe("notification presentation", () => {
  it("stays silent until something asks for the surface", () => {
    const quiet = createNotificationPresentation({
      keys: noticeKeys,
      events: events(),
      meetingNotice: null,
      modelState: "Ready",
      request: null,
      updateNotice: null,
    });

    expect(quiet.mode).toBeNull();
    expect(quiet.escapeIntent).toBe("none");
    expect(quiet.hasActiveOperation).toBe(false);
    expect(quiet.activityAction).toBeNull();
  });

  it("opens what the HUD asked for and lets Escape close it", () => {
    const chat = createNotificationPresentation({
      keys: noticeKeys,
      events: events(),
      meetingNotice: null,
      modelState: "Ready",
      request: "chat",
      updateNotice: null,
    });

    expect(chat.mode).toBe("chat");
    expect(chat.escapeIntent).toBe("dismiss_surface");
  });

  it("gives an active operation the surface and offers to cancel it", () => {
    const recording = createNotificationPresentation({
      keys: noticeKeys,
      events: events({ isVisible: true, state: "recording" }),
      meetingNotice: null,
      modelState: "Ready",
      request: "chat",
      updateNotice: null,
    });

    expect(recording.mode).toBe("recording");
    expect(recording.escapeIntent).toBe("cancel_operation");
    expect(recording.activityDismissal?.intent).toBe("cancel_operation");
    expect(recording.activityDecoration).toBe("microphone");
    expect(recording.activityAction).toEqual({
      face: null,
      intent: "finish_recording",
      isPending: false,
      title: "Finish recording and transcribe",
    });
  });

  it("holds the finish button back while the model loads, with no words on the island", () => {
    const preparing = createNotificationPresentation({
      keys: noticeKeys,
      events: events({ isVisible: true, state: "preparing" }),
      meetingNotice: null,
      modelState: "Loading",
      request: null,
      updateNotice: null,
    });

    expect(preparing.activityText).toBe("");
    expect(preparing.activityDecoration).toBe("none");
    expect(preparing.activityAction).toEqual({
      face: null,
      intent: "finish_recording",
      isPending: true,
      title: "Preparing the transcription model…",
    });
  });

  it("keeps a live recording wordless even when a late load event arrives, and names the load once transcribing waits on it", () => {
    const recording = createNotificationPresentation({
      keys: noticeKeys,
      events: events({ isVisible: true, state: "recording" }),
      meetingNotice: null,
      modelState: "Loading",
      request: null,
      updateNotice: null,
    });
    const transcribing = createNotificationPresentation({
      keys: noticeKeys,
      events: events({ isVisible: true, state: "transcribing" }),
      meetingNotice: null,
      modelState: "Loading",
      request: null,
      updateNotice: null,
    });

    expect(recording.activityText).toBe("");
    expect(recording.activityAction?.isPending).toBe(false);
    expect(transcribing.activityText).toBe(
      "Preparing the transcription model…"
    );
  });

  it("shows a background download only when nothing was requested", () => {
    const download = {
      model_id: "polish-qwen3-4b-instruct-2507",
      percentage: 10,
    };
    const alone = createNotificationPresentation({
      keys: noticeKeys,
      events: events({ download }),
      meetingNotice: null,
      modelState: "Ready",
      request: null,
      updateNotice: null,
    });
    const behindChat = createNotificationPresentation({
      keys: noticeKeys,
      events: events({ download }),
      meetingNotice: null,
      modelState: "Ready",
      request: "chat",
      updateNotice: null,
    });

    expect(alone.mode).toBe("recording");
    expect(alone.activityText).toBe("Downloading the language model… 10%");
    expect(behindChat.mode).toBe("chat");
  });

  it("leaves an open surface in place when a download fails behind it, and tells the failure once it closes", () => {
    const failure: OverlayActivityEvent[] = [
      {
        download: { model_id: "polish-qwen3-4b-instruct-2507", percentage: 25 },
        type: "download_progress",
      },
      { modelId: "polish-qwen3-4b-instruct-2507", type: "download_failed" },
    ];
    const failed = failure.reduce(
      reduceOverlayActivity,
      initialOverlayActivity
    );
    const afterFailure = events({
      isVisible: failed.isVisible,
      state: failed.state,
      warningMessage: failed.warningMessage,
    });
    const behindPanel = createNotificationPresentation({
      keys: noticeKeys,
      events: afterFailure,
      meetingNotice: null,
      modelState: "Ready",
      request: "panel",
      updateNotice: null,
    });
    const alone = createNotificationPresentation({
      keys: noticeKeys,
      events: afterFailure,
      meetingNotice: null,
      modelState: "Ready",
      request: null,
      updateNotice: null,
    });

    expect(behindPanel.mode).toBe("panel");
    expect(alone.mode).toBe("recording");
    expect(alone.activityText).toBe(DOWNLOAD_FAILED);
  });

  it("lets a warning about a dictation take the island from an open surface", () => {
    const warned = createNotificationPresentation({
      keys: noticeKeys,
      events: events({
        isVisible: true,
        state: "warning",
        warningMessage: "No selected text was copied",
      }),
      meetingNotice: null,
      modelState: "Ready",
      request: "panel",
      updateNotice: null,
    });

    expect(warned.mode).toBe("recording");
    expect(warned.activityText).toBe("No selected text was copied");
  });

  it("offers the download that unblocks a dictation, and keeps it on screen", () => {
    const blocked = createNotificationPresentation({
      keys: noticeKeys,
      events: events({
        isVisible: true,
        remedy: "download_transcription_model",
        state: "warning",
      }),
      meetingNotice: meetingNotice(),
      modelState: "Ready",
      request: null,
      updateNotice: null,
    });

    expect(blocked.mode).toBe("recording");
    expect(blocked.activityAction).toEqual({
      face: { label: "Download", tone: "lit" },
      intent: "download_transcription_model",
      isPending: false,
      title: "Download the transcription model",
    });
    expect(blocked.activityDismissal?.intent).toBe("dismiss_surface");
  });

  it("reports a broken event bridge as a dismissable error", () => {
    const failed = createNotificationPresentation({
      keys: noticeKeys,
      events: events({ eventError: "The island lost its connection." }),
      meetingNotice: null,
      modelState: "Ready",
      request: null,
      updateNotice: null,
    });

    expect(failed.mode).toBe("recording");
    expect(failed.activityVisualState).toBe("error");
    expect(failed.activityDismissal?.intent).toBe("dismiss_surface");
  });
});
