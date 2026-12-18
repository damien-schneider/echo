import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import type { TranscriptionProfileStatus } from "@/lib/types";
import { mockExports } from "@/test/mock-exports";

type EventHandler = (event: { payload: unknown }) => unknown;

const handlers = new Map<string, EventHandler>();
let registrations = 0;
let failingEvent: string | null = null;

let profilesFailure: string | null = null;

await mockExports("@tauri-apps/api/core", {
  invoke: (command: string) => {
    if (command !== "get_transcription_profiles") {
      return Promise.resolve(null);
    }
    return profilesFailure === null
      ? Promise.resolve([])
      : Promise.reject(profilesFailure);
  },
});

await mockExports("@tauri-apps/api/event", {
  listen: (event: string, handler: EventHandler) => {
    if (event === failingEvent) {
      return Promise.reject(new Error("listen failed"));
    }
    registrations += 1;
    handlers.set(event, handler);
    return Promise.resolve(() => {
      registrations -= 1;
      handlers.delete(event);
    });
  },
});

// a static import would load the store before the Tauri mocks exist
const { useModelStore } = await import("@/stores/model-store");

const deliver = (event: string, payload: unknown) =>
  handlers.get(event)?.({ payload });

const smallProgress = {
  downloaded: 10,
  model_id: "small",
  percentage: 5,
  total: 200,
};

const profile = (
  size: TranscriptionProfileStatus["size"],
  isActive: boolean
): TranscriptionProfileStatus => ({
  description: "",
  download_size_mb: 500,
  is_active: isActive,
  is_downloaded: isActive,
  is_downloading: false,
  is_recommended: false,
  label: size,
  memory_mb: 900,
  partial_download_mb: null,
  size,
});

// Small is in use; Large is only on disk (or on its way) for later
const smallInUse = [profile("small", true), profile("large", false)];

const largeProgress = { ...smallProgress, model_id: "large" };

let stopListening: () => void = () => undefined;

beforeEach(async () => {
  failingEvent = null;
  profilesFailure = null;
  useModelStore.setState({
    downloadProgress: new Map(),
    downloadStats: new Map(),
    error: null,
    loadingSize: null,
    modelStatus: "unloaded",
    profiles: { data: smallInUse, status: "ready" },
    selectingSize: null,
  });
  stopListening = await useModelStore.getState().setupListeners();
});

afterEach(async () => {
  stopListening();
  await Promise.resolve();
});

describe("listing the transcription models", () => {
  it("keeps the backend's reason when the list fails, apart from action errors", async () => {
    profilesFailure = "disk read failed";

    await useModelStore.getState().loadProfiles();

    expect(useModelStore.getState().profiles).toEqual({
      detail: "disk read failed",
      status: "error",
    });
    expect(useModelStore.getState().error).toBeNull();
  });
});

describe("model store", () => {
  it("shows a model as loading when Rust sends null for the fields it leaves out", () => {
    deliver("model-state-changed", {
      error: null,
      event_type: "loading_started",
      model_id: "small",
      model_name: null,
    });

    expect(useModelStore.getState().modelStatus).toBe("loading");
    expect(useModelStore.getState().loadingSize).toBe("small");
  });

  it("returns to ready when a load completes with a null error", () => {
    useModelStore.setState({ loadingSize: "small", modelStatus: "loading" });

    deliver("model-state-changed", {
      error: null,
      event_type: "loading_completed",
      model_id: "small",
      model_name: "Small",
    });

    expect(useModelStore.getState().modelStatus).toBe("ready");
    expect(useModelStore.getState().loadingSize).toBeNull();
  });

  it("stops reporting a download as running once it completes", async () => {
    deliver("model-download-progress", smallProgress);
    expect(useModelStore.getState().modelStatus).toBe("downloading");

    await deliver("model-download-complete", "small");

    expect(useModelStore.getState().modelStatus).toBe("unloaded");
    expect(useModelStore.getState().downloadProgress.has("small")).toBe(false);
  });

  it("forgets a download's progress when its completion event was missed", async () => {
    useModelStore.setState({
      downloadProgress: new Map([["small", smallProgress]]),
      downloadStats: new Map([
        ["small", { lastUpdate: 0, speed: 1, totalDownloaded: 10 }],
      ]),
    });

    await useModelStore.getState().selectProfile("small");

    expect(useModelStore.getState().downloadProgress.has("small")).toBe(false);
    expect(useModelStore.getState().downloadStats.has("small")).toBe(false);
    expect(useModelStore.getState().modelStatus).toBe("ready");
  });

  it("leaves the model in use alone while another one downloads", async () => {
    useModelStore.setState({ modelStatus: "ready" });

    deliver("model-download-progress", largeProgress);
    deliver("model-download-failed", "large");
    deliver("model-download-progress", largeProgress);
    await deliver("model-download-complete", "large");

    expect(useModelStore.getState().modelStatus).toBe("ready");
    expect(useModelStore.getState().error).toBeNull();
  });

  it("keeps the other model's download progress for its own row", () => {
    useModelStore.setState({ modelStatus: "ready" });

    deliver("model-download-progress", largeProgress);

    expect(useModelStore.getState().downloadProgress.get("large")).toEqual(
      largeProgress
    );
  });

  it("follows the download of the model being chosen", () => {
    useModelStore.setState({ modelStatus: "ready", selectingSize: "large" });

    deliver("model-download-progress", largeProgress);
    expect(useModelStore.getState().modelStatus).toBe("downloading");

    deliver("model-download-failed", "large");
    expect(useModelStore.getState().modelStatus).toBe("error");
  });

  it("forgets the model being chosen once the choice settles", async () => {
    await useModelStore.getState().selectProfile("large");

    expect(useModelStore.getState().selectingSize).toBeNull();
  });

  it("reports a failed download with the shared copy", () => {
    deliver("model-download-failed", "small");

    expect(useModelStore.getState().error).toBe(
      "Download failed. Check your connection, then retry."
    );
    expect(useModelStore.getState().modelStatus).toBe("error");
  });
});

describe("model store events subscription", () => {
  it("registers once however many screens follow it", async () => {
    const before = registrations;
    const second = await useModelStore.getState().setupListeners();
    expect(registrations).toBe(before);

    second();
    await Promise.resolve();
    expect(registrations).toBe(before);
    expect(handlers.has("model-download-progress")).toBe(true);
  });

  it("stops listening once the last screen lets go", async () => {
    stopListening();
    stopListening();
    await Promise.resolve();
    expect(registrations).toBe(0);
    stopListening = await useModelStore.getState().setupListeners();
    expect(registrations).toBe(4);
  });

  it("drops every listener when one of them can't register", async () => {
    stopListening();
    await Promise.resolve();
    failingEvent = "model-download-failed";

    await expect(useModelStore.getState().setupListeners()).rejects.toThrow(
      "listen failed"
    );
    expect(registrations).toBe(0);
  });
});
