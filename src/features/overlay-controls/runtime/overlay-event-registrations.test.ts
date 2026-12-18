import { describe, expect, it } from "bun:test";
import { motionValue } from "motion/react";
import {
  initialOverlayActivity,
  reduceOverlayActivity,
} from "@/features/overlay-controls/runtime/overlay-activity-state";
import { DOWNLOAD_FAILED } from "@/lib/copy";
import { mockExports } from "@/test/mock-exports";

type EventHandler = (event: { payload: unknown }) => void;

const handlers = new Map<string, EventHandler>();

await mockExports("@tauri-apps/api/event", {
  listen: (event: string, handler: EventHandler) => {
    handlers.set(event, handler);
    return Promise.resolve(() => undefined);
  },
});

// a static import would load the registrations before the Tauri mock exists
const { overlayEventRegistrations } = await import(
  "@/features/overlay-controls/runtime/overlay-event-registrations"
);

const mediumProgress = {
  downloaded: 10,
  model_id: "medium",
  percentage: 5,
  total: 200,
};

const activityAfter = async (deliveries: [string, unknown][]) => {
  let activity = initialOverlayActivity;
  const registrations = overlayEventRegistrations({
    dispatch: (event) => {
      activity = reduceOverlayActivity(activity, event);
    },
    onSurface: () => undefined,
    surfaceEvent: "notification-surface",
    voice: motionValue(0),
  });
  await Promise.all(registrations.map((register) => register()));
  for (const [event, payload] of deliveries) {
    handlers.get(event)?.({ payload });
  }
  return activity;
};

describe("overlay download events", () => {
  it("leaves a failure notice on the island when the download it was showing fails", async () => {
    const activity = await activityAfter([
      ["model-download-progress", mediumProgress],
      ["model-download-failed", "medium"],
    ]);

    expect(activity.download).toBeNull();
    expect(activity.isVisible).toBe(true);
    expect(activity.warningMessage).toBe(DOWNLOAD_FAILED);
  });

  it("clears a completed download without a notice", async () => {
    const activity = await activityAfter([
      ["model-download-progress", mediumProgress],
      ["model-download-complete", "medium"],
    ]);

    expect(activity.download).toBeNull();
    expect(activity.isVisible).toBe(false);
    expect(activity.warningMessage).toBe("");
  });
});

describe("island notices", () => {
  it("carries Rust's notice code beside its sentence", async () => {
    const activity = await activityAfter([
      [
        "show-overlay",
        {
          action: "download_transcription_model",
          message: "Download the Medium model to dictate.",
          notice: { code: "transcription_model_missing", model: "Medium" },
          state: "warning",
        },
      ],
    ]);

    expect(activity.notice).toEqual({
      code: "transcription_model_missing",
      model: "Medium",
    });
    expect(activity.remedy).toBe("download_transcription_model");
  });

  it("drops the notice when the next line has none", async () => {
    const activity = await activityAfter([
      [
        "show-overlay",
        {
          message: "No speech detected. Nothing was heard.",
          notice: { code: "no_speech" },
          state: "warning",
        },
      ],
      ["show-overlay", { message: "Opened Safari", state: "tool" }],
    ]);

    expect(activity.notice).toBeNull();
  });
});
