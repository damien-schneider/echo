import type { useOverlayEvents } from "@/features/overlay-controls/use-overlay-events";
import type { MeetingNotice } from "@/features/overlay-notification/meeting-notice";
import { lineContent } from "@/features/overlay-notification/message/island-activity";
import type { NoticeKeys } from "@/features/overlay-notification/message/island-notice";
import type { UpdateNotice } from "@/features/overlay-notification/update-notice";

type OverlayEvents = ReturnType<typeof useOverlayEvents>;

export const events = (
  overrides: Partial<OverlayEvents> = {}
): OverlayEvents => ({
  dismissPassiveActivity: () => undefined,
  download: null,
  eventError: null,
  isSurfaceReady: true,
  isVisible: false,
  notice: null,
  remedy: null,
  state: "recording",
  streamingText: "",
  surface: null,
  warningMessage: "",
  ...overrides,
});

// A Mac user's default bindings.
export const noticeKeys: NoticeKeys = {
  canReadSelections: true,
  dictate: "⌥ Space",
  polish: "⌥ 1",
};

export const meetingNotice = (
  overrides: Partial<MeetingNotice> = {}
): MeetingNotice => ({
  actionLabel: "Stop the meeting",
  content: lineContent("meeting", "12:05"),
  decoration: "microphone",
  isDismissible: true,
  key: "recording-7",
  text: "12:05",
  visualState: "steady",
  ...overrides,
});

export const updateNotice = (
  overrides: Partial<UpdateNotice> = {}
): UpdateNotice => ({
  actionLabel: "Update",
  content: lineContent("notice", "Echo 0.5.0 is available"),
  decoration: "none",
  isDismissible: true,
  text: "Echo 0.5.0 is available",
  visualState: "steady",
  ...overrides,
});
