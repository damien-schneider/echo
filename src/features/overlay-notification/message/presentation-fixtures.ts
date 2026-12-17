import type { useOverlayEvents } from "@/features/overlay-controls/use-overlay-events";
import type { MeetingNotice } from "@/features/overlay-notification/meeting-notice";
import { lineContent } from "@/features/overlay-notification/message/island-activity";
import type { UpdateNotice } from "@/features/overlay-notification/update-notice";

/// Test inputs for the notification presentation: quiet events, a running meeting, an offered update.
export type OverlayEvents = ReturnType<typeof useOverlayEvents>;

export const events = (
  overrides: Partial<OverlayEvents> = {}
): OverlayEvents => ({
  dismissPassiveActivity: () => undefined,
  download: null,
  eventError: null,
  isSurfaceReady: true,
  isVisible: false,
  remedy: null,
  state: "recording",
  streamingText: "",
  surface: null,
  warningMessage: "",
  ...overrides,
});

export const meetingNotice = (
  overrides: Partial<MeetingNotice> = {}
): MeetingNotice => ({
  actionLabel: "Stop the meeting",
  content: lineContent("meeting", "00:12:05"),
  decoration: "microphone",
  isDismissible: true,
  key: "recording-7",
  text: "00:12:05",
  visualState: "steady",
  ...overrides,
});

export const updateNotice = (
  overrides: Partial<UpdateNotice> = {}
): UpdateNotice => ({
  actionLabel: "Update",
  content: lineContent("notice", "Update available · v0.5.0"),
  decoration: "none",
  isDismissible: true,
  text: "Update available · v0.5.0",
  visualState: "steady",
  ...overrides,
});
