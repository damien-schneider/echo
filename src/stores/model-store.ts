import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { useEffect } from "react";
import { z } from "zod";
import { create } from "zustand";
import {
  clearDownloadFailure,
  type DownloadProgress,
  DownloadProgressSchema,
  type DownloadStats,
} from "@/features/model-download/download-state";
import { latestOnly } from "@/lib/async/latest-only";
import {
  dataOr,
  LOADING,
  type Load,
  readCommand,
  settle,
} from "@/lib/async/load-state";
import { couldnt, DOWNLOAD_FAILED } from "@/lib/copy";
import { ModelStateEventSchema } from "@/lib/models/model-state";
import { listenCancellable } from "@/lib/tauri-listener";
import {
  type TranscriptionModelSize,
  TranscriptionModelSizeSchema,
  type TranscriptionProfileStatus,
  TranscriptionProfileStatusSchema,
} from "@/lib/types";
import { megabytesFromBytes } from "@/lib/utils/format";

type ModelStatus =
  | "ready"
  | "loading"
  | "downloading"
  | "error"
  | "unloaded"
  | "none";

const isTranscriptionModelId = (modelId: unknown): modelId is string =>
  TranscriptionModelSizeSchema.safeParse(modelId).success;

const LOAD_FAILED = couldnt("load the transcription model");
const STATUS_FAILED = couldnt("check the transcription model");

interface ModelStore {
  deleteProfile: (size: TranscriptionModelSize) => Promise<void>;
  downloadProgress: Map<string, DownloadProgress>;
  downloadStats: Map<string, DownloadStats>;
  /** The last choice, load or download that failed; the list's own load failure is in `profiles`. */
  error: string | null;
  initialize: () => Promise<void>;
  loadingSize: TranscriptionModelSize | null;
  loadProfiles: () => Promise<void>;
  modelStatus: ModelStatus;
  profiles: Load<TranscriptionProfileStatus[]>;
  /** The model a choice is fetching or loading; it isn't active until that ends. */
  selectingSize: TranscriptionModelSize | null;
  selectProfile: (size: TranscriptionModelSize) => Promise<void>;
  /** Shared subscription: the first caller starts it, the last stop ends it. */
  setupListeners: () => Promise<() => void>;
}

type SetState = (
  update: Partial<ModelStore> | ((state: ModelStore) => Partial<ModelStore>)
) => void;
type GetState = () => ModelStore;

// Mount, downloads and choices all reload the list: only the newest read lands.
const readProfiles = latestOnly(() =>
  settle(() =>
    readCommand(
      "get_transcription_profiles",
      TranscriptionProfileStatusSchema.array()
    )
  )
);

const LoadedModelSchema = z.string().nullable();

const NO_PROFILES: TranscriptionProfileStatus[] = [];

/** The transcription models once listed; none while loading or after a failed load. */
export const profilesOf = (state: Pick<ModelStore, "profiles">) =>
  dataOr(state.profiles, NO_PROFILES);

const withoutDownload = (
  state: Pick<ModelStore, "downloadProgress" | "downloadStats">,
  modelId: string
) => {
  const cleared = clearDownloadFailure({
    modelId,
    progress: state.downloadProgress,
    stats: state.downloadStats,
  });
  return { downloadProgress: cleared.progress, downloadStats: cleared.stats };
};

/** Dictation's status follows the model in use, or the one being chosen — not a Storage fetch. */
const followsDictationModel = (
  state: Pick<ModelStore, "profiles" | "selectingSize">,
  modelId: string
) =>
  state.selectingSize === modelId ||
  profilesOf(state).some(
    (profile) => profile.is_active && profile.size === modelId
  );

const SPEED_SAMPLE_SECONDS = 0.5;

const nextDownloadStats = (
  current: DownloadStats | undefined,
  progress: DownloadProgress,
  now: number
): DownloadStats | undefined => {
  if (!current) {
    return { lastUpdate: now, speed: 0, totalDownloaded: progress.downloaded };
  }
  const elapsedSeconds = (now - current.lastUpdate) / 1000;
  if (elapsedSeconds <= SPEED_SAMPLE_SECONDS) {
    return;
  }
  const instantSpeed = Math.max(
    0,
    megabytesFromBytes(progress.downloaded - current.totalDownloaded) /
      elapsedSeconds
  );
  return {
    lastUpdate: now,
    speed:
      current.speed > 0
        ? current.speed * 0.8 + instantSpeed * 0.2
        : instantSpeed,
    totalDownloaded: progress.downloaded,
  };
};

const applyModelStateEvent = (set: SetState, payload: unknown) => {
  const parsed = ModelStateEventSchema.safeParse(payload);
  if (!parsed.success) {
    return;
  }
  switch (parsed.data.event_type) {
    case "loading_started": {
      const size = TranscriptionModelSizeSchema.safeParse(parsed.data.model_id);
      set({
        error: null,
        loadingSize: size.success ? size.data : null,
        modelStatus: "loading",
      });
      break;
    }
    case "loading_completed":
      set({ error: null, loadingSize: null, modelStatus: "ready" });
      break;
    case "loading_failed":
      console.error("Transcription model failed to load:", parsed.data.error);
      set({ error: LOAD_FAILED, loadingSize: null, modelStatus: "error" });
      break;
    case "unloaded":
      set({ error: null, modelStatus: "unloaded" });
      break;
    default:
      break;
  }
};

const applyDownloadProgress = (set: SetState, payload: unknown) => {
  const parsed = DownloadProgressSchema.safeParse(payload);
  if (!(parsed.success && isTranscriptionModelId(parsed.data.model_id))) {
    return;
  }
  const progress = parsed.data;
  set((state) => {
    const downloadProgress = new Map(state.downloadProgress);
    downloadProgress.set(progress.model_id, progress);
    const downloadStats = new Map(state.downloadStats);
    const stats = nextDownloadStats(
      downloadStats.get(progress.model_id),
      progress,
      Date.now()
    );
    if (stats) {
      downloadStats.set(progress.model_id, stats);
    }
    return {
      downloadProgress,
      downloadStats,
      modelStatus: followsDictationModel(state, progress.model_id)
        ? "downloading"
        : state.modelStatus,
    };
  });
};

const applyDownloadComplete = async (
  set: SetState,
  get: GetState,
  payload: unknown
) => {
  if (!isTranscriptionModelId(payload)) {
    return;
  }
  set((state) => ({
    ...withoutDownload(state, payload),
    modelStatus:
      followsDictationModel(state, payload) &&
      state.modelStatus === "downloading"
        ? "unloaded"
        : state.modelStatus,
  }));
  await get().loadProfiles();
};

const applyDownloadFailed = (set: SetState, payload: unknown) => {
  if (!isTranscriptionModelId(payload)) {
    return;
  }
  set((state) =>
    followsDictationModel(state, payload)
      ? {
          ...withoutDownload(state, payload),
          error: DOWNLOAD_FAILED,
          modelStatus: "error",
        }
      : withoutDownload(state, payload)
  );
};

const registerListeners = async (set: SetState, get: GetState) => {
  const registrations = await Promise.allSettled([
    listen<unknown>("model-state-changed", (event) =>
      applyModelStateEvent(set, event.payload)
    ),
    listen<unknown>("model-download-progress", (event) =>
      applyDownloadProgress(set, event.payload)
    ),
    listen<unknown>("model-download-complete", (event) =>
      applyDownloadComplete(set, get, event.payload)
    ),
    listen<unknown>("model-download-failed", (event) =>
      applyDownloadFailed(set, event.payload)
    ),
  ]);
  const unlisteners = registrations.flatMap((registration) =>
    registration.status === "fulfilled" ? [registration.value] : []
  );
  const failure = registrations.find(
    (registration) => registration.status === "rejected"
  );
  if (failure) {
    for (const unlisten of unlisteners) {
      unlisten();
    }
    throw failure.reason;
  }
  return unlisteners;
};

const createSharedListeners = (set: SetState, get: GetState) => {
  let users = 0;
  let running: Promise<UnlistenFn[]> | null = null;
  return async () => {
    users += 1;
    running ??= registerListeners(set, get).catch((error: unknown) => {
      running = null;
      throw error;
    });
    try {
      await running;
    } catch (error) {
      users -= 1;
      throw error;
    }
    let stopped = false;
    return () => {
      if (stopped) {
        return;
      }
      stopped = true;
      users -= 1;
      if (users === 0) {
        const stopping = running;
        running = null;
        stopping?.then((unlisteners) => {
          for (const unlisten of unlisteners) {
            unlisten();
          }
        });
      }
    };
  };
};

const failedSelection = (profile: TranscriptionProfileStatus | undefined) =>
  profile?.is_downloaded ? LOAD_FAILED : DOWNLOAD_FAILED;

export const useModelStore = create<ModelStore>((set, get) => ({
  deleteProfile: async (size) => {
    await invoke("delete_model", { modelId: size });
    await get().loadProfiles();
  },
  downloadProgress: new Map(),
  downloadStats: new Map(),
  error: null,

  initialize: async () => {
    await get().loadProfiles();
    try {
      const loadedModel = await readCommand(
        "get_transcription_model_status",
        LoadedModelSchema
      );
      const active = profilesOf(get()).find((profile) => profile.is_active);
      if (!active?.is_downloaded) {
        set({ modelStatus: "none" });
      } else if (loadedModel === active.size) {
        set({ modelStatus: "ready" });
      } else {
        set({ modelStatus: "unloaded" });
      }
    } catch (error) {
      console.error("Couldn’t read the transcription model status:", error);
      set({ error: STATUS_FAILED, modelStatus: "error" });
    }
  },

  loadingSize: null,
  loadProfiles: async () => {
    const read = await readProfiles();
    if (read.current) {
      set({ profiles: read.value });
    }
  },
  modelStatus: "unloaded",
  profiles: LOADING,

  selectProfile: async (size) => {
    const profile = profilesOf(get()).find(
      (candidate) => candidate.size === size
    );
    set({
      error: null,
      modelStatus: profile?.is_downloaded ? "loading" : "downloading",
      selectingSize: size,
    });
    try {
      await invoke("select_transcription_model_size", { size });
      await get().loadProfiles();
      set((state) => ({
        ...withoutDownload(state, size),
        modelStatus: "ready",
        selectingSize: null,
      }));
    } catch (error) {
      console.error(`Couldn’t select the ${size} model:`, error);
      set((state) => ({
        ...withoutDownload(state, size),
        error: failedSelection(profile),
        modelStatus: "error",
        selectingSize: null,
      }));
      throw error;
    }
  },

  selectingSize: null,
  setupListeners: createSharedListeners(set, get),
}));

/** Shows the model list loading again, then reads it: Try again after a failed load. */
export const retryProfiles = () => {
  useModelStore.setState({ profiles: LOADING });
  useModelStore.getState().loadProfiles();
};

export const useModelStoreSync = () => {
  const initialize = useModelStore((state) => state.initialize);
  const setupListeners = useModelStore((state) => state.setupListeners);
  useEffect(() => {
    initialize().catch(() => undefined);
    return listenCancellable(setupListeners);
  }, [initialize, setupListeners]);
};
