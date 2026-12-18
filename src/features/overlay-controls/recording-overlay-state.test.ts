import { describe, expect, it } from "bun:test";
import {
  activityDecorationFor,
  activityEdgeFor,
  activityVisualStateFor,
  hasHorizontalOverflow,
  hudModeFor,
  isDisplayableProgress,
  islandActionStateFor,
  modelDownloadLabel,
  modelStateLabel,
  notificationModeFor,
  overlayActivityText,
  overlayDisplayText,
  overlayEscapeIntent,
  polishControlIntent,
} from "@/features/overlay-controls/recording-overlay-state";
import type { PolishStatus } from "@/lib/types";

describe("hudModeFor", () => {
  it("rests as a handle and widens only for its action row", () => {
    expect(hudModeFor(false)).toBe("compact");
    expect(hudModeFor(true)).toBe("actions");
  });
});

describe("notificationModeFor", () => {
  it("says nothing while there is nothing to say", () => {
    expect(notificationModeFor({ isShown: false, request: null })).toBeNull();
  });

  it("opens the surface the HUD asked for", () => {
    expect(notificationModeFor({ isShown: false, request: "chat" })).toBe(
      "chat"
    );
    expect(notificationModeFor({ isShown: false, request: "panel" })).toBe(
      "panel"
    );
  });

  it("never lets a requested surface hide shortcut-started recording", () => {
    expect(notificationModeFor({ isShown: true, request: "chat" })).toBe(
      "recording"
    );
  });
});

describe("island presentation states", () => {
  it("keeps recording stoppable while other active work is busy", () => {
    expect(
      islandActionStateFor({ hasActiveOperation: true, isRecording: true })
    ).toBe("recording");
    expect(
      islandActionStateFor({ hasActiveOperation: true, isRecording: false })
    ).toBe("busy");
    expect(
      islandActionStateFor({ hasActiveOperation: false, isRecording: false })
    ).toBe("idle");
  });

  it("gives errors precedence over processing animation", () => {
    expect(activityVisualStateFor({ hasError: true, isProcessing: true })).toBe(
      "error"
    );
    expect(
      activityVisualStateFor({ hasError: false, isProcessing: true })
    ).toBe("processing");
  });

  it("gives Polish its own orbit without reusing audio activity", () => {
    expect(
      activityDecorationFor({
        hasError: false,
        isPolishing: true,
        isPreparing: false,
        isRecording: false,
        isTranscribing: false,
        showsDownload: false,
      })
    ).toBe("orbit");
    expect(
      activityDecorationFor({
        hasError: false,
        isPolishing: false,
        isPreparing: false,
        isRecording: true,
        isTranscribing: false,
        showsDownload: false,
      })
    ).toBe("microphone");
    expect(
      activityDecorationFor({
        hasError: false,
        isPolishing: false,
        isPreparing: false,
        isRecording: false,
        isTranscribing: true,
        showsDownload: false,
      })
    ).toBe("progress");
  });

  it("keeps the edge dark while the model loads, the finish slot already says it", () => {
    expect(
      activityDecorationFor({
        hasError: false,
        isPolishing: false,
        isPreparing: true,
        isRecording: false,
        isTranscribing: false,
        showsDownload: true,
      })
    ).toBe("none");
  });

  it("lets light drift along the free edge while Echo works, lets it follow the voice while it listens, leaves a settled edge dark", () => {
    expect(activityEdgeFor("orbit")).toBe("drift");
    expect(activityEdgeFor("progress")).toBe("drift");
    expect(activityEdgeFor("microphone")).toBe("voice");
    expect(activityEdgeFor("none")).toBeNull();
  });
});

describe("activity text overflow", () => {
  it("does not mask text that fits its viewport", () => {
    expect(hasHorizontalOverflow({ clientWidth: 240, scrollWidth: 240 })).toBe(
      false
    );
    expect(hasHorizontalOverflow({ clientWidth: 240, scrollWidth: 120 })).toBe(
      false
    );
  });

  it("masks text only when content extends beyond its viewport", () => {
    expect(hasHorizontalOverflow({ clientWidth: 240, scrollWidth: 241 })).toBe(
      true
    );
  });
});

describe("overlayEscapeIntent", () => {
  it("registers global cancellation only for an active operation", () => {
    expect(
      overlayEscapeIntent({ hasActiveOperation: true, mode: "recording" })
    ).toBe("cancel_operation");
  });

  it("dismisses focused chat and model panels locally", () => {
    expect(
      overlayEscapeIntent({ hasActiveOperation: false, mode: "chat" })
    ).toBe("dismiss_surface");
    expect(
      overlayEscapeIntent({ hasActiveOperation: false, mode: "panel" })
    ).toBe("dismiss_surface");
  });

  it("does not capture Escape while the resident control is idle", () => {
    expect(
      overlayEscapeIntent({ hasActiveOperation: false, mode: "compact" })
    ).toBe("none");
    expect(
      overlayEscapeIntent({ hasActiveOperation: false, mode: "actions" })
    ).toBe("none");
  });

  it("does not globally capture Escape for a non-operation error surface", () => {
    expect(
      overlayEscapeIntent({ hasActiveOperation: false, mode: "recording" })
    ).toBe("none");
  });
});

describe("polishControlIntent", () => {
  const status = (state: PolishStatus["state"]): PolishStatus => ({
    message: state,
    state,
  });

  it("runs immediately only when the local model is ready", () => {
    expect(polishControlIntent(status("ready"))).toBe("run");
  });

  it("opens model UI for missing, loading, downloading, and repair states", () => {
    for (const state of [
      "not_downloaded",
      "preparing",
      "downloading",
      "verifying",
      "loading",
      "repair",
    ] satisfies PolishStatus["state"][]) {
      expect(polishControlIntent(status(state))).toBe("open_panel");
    }
  });
});

describe("modelDownloadLabel", () => {
  it("names every language model by its kind, not just the default one", () => {
    expect(modelDownloadLabel("polish-qwen3-4b-instruct-2507", 42.4)).toBe(
      "Downloading the language model… 42%"
    );
    expect(modelDownloadLabel("polish-gemma-4-e2b-it", 42.4)).toBe(
      "Downloading the language model… 42%"
    );
  });

  it("names the speaker and transcription models by their kind", () => {
    expect(modelDownloadLabel("diarization-sortformer", 7)).toBe(
      "Downloading the speaker detection model… 7%"
    );
    expect(modelDownloadLabel("medium", 42.4)).toBe(
      "Downloading the transcription model… 42%"
    );
  });
});

describe("modelStateLabel", () => {
  it("returns null when model is Ready (no badge)", () => {
    expect(
      modelStateLabel({ modelState: "Ready", overlayState: "transcribing" })
    ).toBeNull();
  });

  it("returns null when Unloaded (no badge until user acts)", () => {
    expect(
      modelStateLabel({ modelState: "Unloaded", overlayState: "transcribing" })
    ).toBeNull();
  });

  it("returns an English preparing label while Loading", () => {
    expect(
      modelStateLabel({ modelState: "Loading", overlayState: "transcribing" })
    ).toBe("Preparing the transcription model…");
  });

  it("returns an English error label on Error", () => {
    expect(
      modelStateLabel({ modelState: "Error", overlayState: "transcribing" })
    ).toBe("Couldn’t load the transcription model. Try again.");
  });

  it("stays quiet about a loading model while capturing, yet still reports a failed one", () => {
    expect(
      modelStateLabel({ modelState: "Loading", overlayState: "preparing" })
    ).toBeNull();
    expect(
      modelStateLabel({ modelState: "Loading", overlayState: "recording" })
    ).toBeNull();
    expect(
      modelStateLabel({ modelState: "Error", overlayState: "recording" })
    ).toBe("Couldn’t load the transcription model. Try again.");
  });
});

describe("overlayDisplayText", () => {
  it("shows streaming transcription even while the model badge is set", () => {
    expect(
      overlayDisplayText({
        modelBadge: "Preparing the transcription model…",
        state: "recording",
        streamingText: "bonjour le monde",
        warningMessage: "",
      })
    ).toBe("bonjour le monde");
  });

  it("shows the model badge when there is no streaming text or warning", () => {
    expect(
      overlayDisplayText({
        modelBadge: "Preparing the transcription model…",
        state: "recording",
        streamingText: "",
        warningMessage: "",
      })
    ).toBe("Preparing the transcription model…");
  });

  it("prioritises the warning message in warning state", () => {
    expect(
      overlayDisplayText({
        modelBadge: "Couldn’t load the transcription model. Try again.",
        state: "warning",
        streamingText: "",
        warningMessage: "File transcription in progress",
      })
    ).toBe("File transcription in progress");
  });

  it("prioritises the warning message in tool state", () => {
    expect(
      overlayDisplayText({
        modelBadge: null,
        state: "tool",
        streamingText: "ignored",
        warningMessage: "Running tool…",
      })
    ).toBe("Running tool…");
  });

  it("uses Rust processing copy for the dedicated Polish state", () => {
    expect(
      overlayDisplayText({
        modelBadge: null,
        state: "processing",
        streamingText: "",
        warningMessage: "Polishing…",
      })
    ).toBe("Polishing…");
  });

  it("returns empty string when nothing is to be shown", () => {
    expect(
      overlayDisplayText({
        modelBadge: null,
        state: "recording",
        streamingText: "",
        warningMessage: "",
      })
    ).toBe("");
  });
});

describe("overlayActivityText", () => {
  const base = {
    activityError: null,
    download: { model_id: "medium", percentage: 41 },
    isVisible: true,
    modelBadge: null,
    state: "recording" as const,
    streamingText: "live words",
    warningMessage: "",
  };

  it("keeps live transcription above unrelated downloads", () => {
    expect(overlayActivityText(base)).toBe("live words");
  });

  it("shows stable background download copy only while idle", () => {
    expect(
      overlayActivityText({
        ...base,
        isVisible: false,
        streamingText: "",
      })
    ).toBe("Downloading the transcription model… 41%");
  });

  it("makes actionable island errors visible", () => {
    expect(
      overlayActivityText({
        ...base,
        activityError: "Couldn’t start recording. Try again.",
      })
    ).toBe("Couldn’t start recording. Try again.");
  });

  it("keeps quiet recording visually calm instead of saying Listening", () => {
    expect(
      overlayActivityText({
        ...base,
        download: null,
        streamingText: "",
      })
    ).toBe("");
  });
});

describe("isDisplayableProgress", () => {
  it("accepts text with visible characters", () => {
    expect(isDisplayableProgress("hello")).toBe(true);
    expect(isDisplayableProgress("  x  ")).toBe(true);
  });

  it("rejects empty and whitespace-only payloads", () => {
    expect(isDisplayableProgress("")).toBe(false);
    expect(isDisplayableProgress("   \t\n  ")).toBe(false);
  });
});
