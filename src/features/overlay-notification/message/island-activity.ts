import type { DotGlyphName } from "@/components/ui/dot-glyphs";
import {
  modelDownloadTitle,
  type OverlayDownloadProgress,
  type OverlayState,
} from "@/features/overlay-controls/recording-overlay-state";
import type { IslandNotice } from "@/features/overlay-controls/runtime/overlay-event-payloads";
import {
  type IslandMessage,
  type IslandTone,
  islandMessageFor,
} from "@/features/overlay-notification/message/island-message";
import {
  type NoticeKeys,
  noticeMessage,
} from "@/features/overlay-notification/message/island-notice";

/// What the island draws: the dictation band, its live transcript, or one line of status.
export type ActivityLayout =
  | "dictation"
  | "live"
  | "meeting"
  | "notice"
  | "pending"
  | "progress"
  | "status";

export interface ActivityContent {
  layout: ActivityLayout;
  message: IslandMessage;
  /// 0–100 for a determinate bar.
  progress: number | null;
}

export const noticeContent = (
  text: string,
  tone: IslandTone
): ActivityContent => ({
  layout: "notice",
  message: islandMessageFor({ text, tone }),
  progress: null,
});

export const lineContent = (
  layout: Exclude<ActivityLayout, "progress">,
  title: string,
  glyph: DotGlyphName | null = null
): ActivityContent => ({
  layout,
  message: { glyph, hint: null, title },
  progress: null,
});

export const progressContent = (
  title: string,
  progress: number | null
): ActivityContent => ({
  layout: "progress",
  message: { glyph: null, hint: null, title },
  progress,
});

const STATE_TONE: Partial<Record<OverlayState, IslandTone>> = {
  tool: "done",
  warning: "warning",
};

interface DictationContentOptions {
  activityError: string | null;
  download: OverlayDownloadProgress | null;
  isVisible: boolean;
  keys: NoticeKeys;
  notice: IslandNotice | null;
  state: OverlayState;
  streamingText: string;
  text: string;
}

const visibleContent = ({
  keys,
  notice,
  state,
  streamingText,
  text,
}: DictationContentOptions): ActivityContent => {
  const isCapturing = state === "recording" || state === "transcribing";
  if (isCapturing && streamingText) {
    return lineContent("live", streamingText);
  }
  if (state === "preparing" || state === "recording") {
    return lineContent("dictation", text);
  }
  if (state === "processing") {
    return lineContent("status", text, "wand");
  }
  if (state === "transcribing") {
    return lineContent("status", text);
  }
  if (notice) {
    return {
      layout: "notice",
      message: noticeMessage(notice, keys),
      progress: null,
    };
  }
  return noticeContent(text, STATE_TONE[state] ?? "warning");
};

export const activityContentFor = (
  options: DictationContentOptions
): ActivityContent => {
  if (options.activityError) {
    return noticeContent(options.activityError, "warning");
  }
  if (options.isVisible) {
    return visibleContent(options);
  }
  if (options.download) {
    return progressContent(
      modelDownloadTitle(options.download.model_id),
      options.download.percentage
    );
  }
  return lineContent("status", options.text);
};
