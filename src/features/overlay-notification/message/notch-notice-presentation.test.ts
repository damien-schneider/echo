import { describe, expect, it } from "bun:test";
import { meetingNoticeFor } from "@/features/overlay-notification/meeting-notice";
import {
  events,
  meetingNotice,
  noticeKeys,
  updateNotice,
} from "@/features/overlay-notification/message/presentation-fixtures";
import { createNotificationPresentation } from "@/features/overlay-notification/notification-presentation";

describe("update notices in the notch", () => {
  it("opens the notch with the version and the button that installs it", () => {
    const offered = createNotificationPresentation({
      keys: noticeKeys,
      events: events(),
      meetingNotice: null,
      modelState: "Ready",
      request: null,
      updateNotice: updateNotice(),
    });

    expect(offered.mode).toBe("recording");
    expect(offered.activityText).toBe("Update available · v0.5.0");
    expect(offered.activityContent.message.title).toBe(
      "Update available · v0.5.0"
    );
    expect(offered.activityAction).toEqual({
      face: { label: "Update", tone: "lit" },
      intent: "install_update",
      isPending: false,
      title: "Install the update and restart Echo",
    });
    expect(offered.activityDismissal).toEqual({
      intent: "dismiss_update",
      label: "Dismiss update notice",
    });
  });

  it("keeps the download uninterruptible while it runs", () => {
    const downloading = createNotificationPresentation({
      keys: noticeKeys,
      events: events(),
      meetingNotice: null,
      modelState: "Ready",
      request: null,
      updateNotice: updateNotice({
        actionLabel: null,
        decoration: "progress",
        isDismissible: false,
        text: "Downloading update… 42%",
        visualState: "processing",
      }),
    });

    expect(downloading.activityDecoration).toBe("progress");
    expect(downloading.activityVisualState).toBe("processing");
    expect(downloading.activityAction).toBeNull();
    expect(downloading.activityDismissal).toBeNull();
  });

  it("never takes the surface from recording or from what the HUD opened", () => {
    const whileRecording = createNotificationPresentation({
      keys: noticeKeys,
      events: events({ isVisible: true, state: "recording" }),
      meetingNotice: null,
      modelState: "Ready",
      request: null,
      updateNotice: updateNotice(),
    });
    const behindChat = createNotificationPresentation({
      keys: noticeKeys,
      events: events(),
      meetingNotice: null,
      modelState: "Ready",
      request: "chat",
      updateNotice: updateNotice(),
    });

    expect(whileRecording.activityText).toBe("");
    expect(whileRecording.activityAction?.intent).toBe("finish_recording");
    expect(behindChat.mode).toBe("chat");
    expect(behindChat.activityAction).toBeNull();
  });

  it("steps aside for a running meeting", () => {
    const shared = createNotificationPresentation({
      keys: noticeKeys,
      events: events(),
      meetingNotice: meetingNotice(),
      modelState: "Ready",
      request: null,
      updateNotice: updateNotice(),
    });

    expect(shared.activityText).toBe("12:05");
    expect(shared.activityAction?.intent).toBe("stop_meeting");
  });

  it("waits behind a model download instead of stacking two messages", () => {
    const behindDownload = createNotificationPresentation({
      keys: noticeKeys,
      events: events({
        download: { model_id: "medium", percentage: 30 },
      }),
      meetingNotice: null,
      modelState: "Ready",
      request: null,
      updateNotice: updateNotice(),
    });

    expect(behindDownload.activityText).toBe(
      "Downloading the transcription model… 30%"
    );
    expect(behindDownload.activityAction).toBeNull();
  });
});

describe("meeting notices in the notch", () => {
  it("opens the notch with the timer, the stop button and a hide control", () => {
    const running = createNotificationPresentation({
      keys: noticeKeys,
      events: events(),
      meetingNotice: meetingNotice(),
      modelState: "Ready",
      request: null,
      updateNotice: null,
    });

    expect(running.mode).toBe("recording");
    expect(running.activityText).toBe("12:05");
    expect(running.activityDecoration).toBe("microphone");
    expect(running.activityContent.layout).toBe("meeting");
    expect(running.activityAction).toEqual({
      face: { label: "Stop", tone: "raised" },
      intent: "stop_meeting",
      isPending: false,
      title: "Stop the meeting and transcribe it",
    });
    expect(running.activityDismissal).toEqual({
      intent: "dismiss_meeting",
      label: "Hide the meeting timer",
    });
  });

  it("yields to a dictation in progress and to what the HUD opened", () => {
    const whileDictating = createNotificationPresentation({
      keys: noticeKeys,
      events: events({ isVisible: true, state: "recording" }),
      meetingNotice: meetingNotice(),
      modelState: "Ready",
      request: null,
      updateNotice: null,
    });
    const behindChat = createNotificationPresentation({
      keys: noticeKeys,
      events: events(),
      meetingNotice: meetingNotice(),
      modelState: "Ready",
      request: "chat",
      updateNotice: null,
    });

    expect(whileDictating.activityAction?.intent).toBe("finish_recording");
    expect(behindChat.mode).toBe("chat");
    expect(behindChat.activityAction).toBeNull();
  });

  it("ticks the elapsed time like every other clock and stays hidden once dismissed", () => {
    const active = {
      meeting_id: 7,
      start_time: 1000,
      state: "recording",
    } as const;
    const shown = meetingNoticeFor({
      active,
      dismissedKey: null,
      now: 1_000_000 + 65_000,
    });
    const hidden = meetingNoticeFor({
      active,
      dismissedKey: "recording-7",
      now: 1_000_000 + 65_000,
    });

    expect(shown?.text).toBe("1:05");
    expect(hidden).toBeNull();
  });

  it("announces the transcription pass after the meeting stops", () => {
    const processing = meetingNoticeFor({
      active: { state: "processing" },
      dismissedKey: "recording-7",
      now: 0,
    });

    expect(processing?.text).toBe("Transcribing the meeting…");
    expect(processing?.actionLabel).toBeNull();
    expect(processing?.visualState).toBe("processing");
  });
});
