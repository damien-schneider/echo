import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { z } from "zod";
import { create } from "zustand";
import {
  clearDownloadFailure,
  type DownloadProgress,
  DownloadProgressSchema,
  type DownloadStats,
} from "@/features/model-download/download-state";
import {
  type TranscriptionModelSize,
  TranscriptionModelSizeSchema,
  type TranscriptionProfileStatus,
  TranscriptionProfileStatusSchema,
} from "@/lib/types";

type ModelStatus =
  | "ready"
  | "loading"
  | "downloading"
  | "error"
  | "unloaded"
  | "none";

const ModelStateEventSchema = z.object({
  error: z.string().nullish(),
  event_type: z.string(),
  model_id: z.string().nullish(),
});

const isTranscriptionModelId = (modelId: string) =>
  TranscriptionModelSizeSchema.safeParse(modelId).success;

interface ModelStore {
  deleteProfile: (size: TranscriptionModelSize) => Promise<void>;
  downloadProgress: Map<string, DownloadProgress>;
  downloadStats: Map<string, DownloadStats>;
  error: string | null;
  initialize: () => Promise<void>;
  loadingSize: TranscriptionModelSize | null;
  loadProfiles: () => Promise<void>;
  modelStatus: ModelStatus;
  profiles: TranscriptionProfileStatus[];
  selectProfile: (size: TranscriptionModelSize) => Promise<void>;
  setupListeners: () => Promise<() => void>;
}

const loadProfilePayload = async () => {
  const payload = await invoke<unknown>("get_transcription_profiles");
  return TranscriptionProfileStatusSchema.array().parse(payload);
};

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
      const loadedModel = await invoke<string | null>(
        "get_transcription_model_status"
      );
      const active = get().profiles.find((profile) => profile.is_active);
      if (!active?.is_downloaded) {
        set({ modelStatus: "none" });
      } else if (loadedModel === active.size) {
        set({ modelStatus: "ready" });
      } else {
        set({ modelStatus: "unloaded" });
      }
    } catch (error) {
      console.error("Failed to read transcription status:", error);
      set({
        error: "Couldn't check the transcription model.",
        modelStatus: "error",
      });
    }
  },

  loadingSize: null,
  loadProfiles: async () => {
    try {
      const profiles = await loadProfilePayload();
      set({ error: null, profiles });
    } catch (error) {
      console.error("Failed to load transcription profiles:", error);
      set({ error: "Couldn't load the transcription models." });
    }
  },
  modelStatus: "unloaded",
  profiles: [],

  selectProfile: async (size) => {
    const profile = get().profiles.find((candidate) => candidate.size === size);
    set({
      error: null,
      modelStatus: profile?.is_downloaded ? "loading" : "downloading",
    });
    try {
      await invoke("select_transcription_model_size", { size });
      await get().loadProfiles();
      set((state) => ({
        ...withoutDownload(state, size),
        modelStatus: "ready",
      }));
    } catch (error) {
      set((state) => ({
        ...withoutDownload(state, size),
        error: `${error}`,
        modelStatus: "error",
      }));
      throw error;
    }
  },

  setupListeners: async () => {
    const listeners: UnlistenFn[] = [];

    listeners.push(
      await listen<unknown>("model-state-changed", (event) => {
        const parsed = ModelStateEventSchema.safeParse(event.payload);
        if (!parsed.success) {
          return;
        }
        switch (parsed.data.event_type) {
          case "loading_started": {
            const size = TranscriptionModelSizeSchema.safeParse(
              parsed.data.model_id
            );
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
            set({
              error: parsed.data.error ?? "Failed to load transcription model",
              loadingSize: null,
              modelStatus: "error",
            });
            break;
          case "unloaded":
            set({ error: null, modelStatus: "unloaded" });
            break;
          default:
            break;
        }
      })
    );

    listeners.push(
      await listen<unknown>("model-download-progress", (event) => {
        const parsed = DownloadProgressSchema.safeParse(event.payload);
        if (!parsed.success) {
          return;
        }
        const progress = parsed.data;
        if (!isTranscriptionModelId(progress.model_id)) {
          return;
        }
        const now = Date.now();
        set((state) => {
          const downloadProgress = new Map(state.downloadProgress);
          downloadProgress.set(progress.model_id, progress);
          const downloadStats = new Map(state.downloadStats);
          const current = downloadStats.get(progress.model_id);
          if (current) {
            const elapsedSeconds = (now - current.lastUpdate) / 1000;
            if (elapsedSeconds > 0.5) {
              const instantSpeed =
                (progress.downloaded - current.totalDownloaded) /
                (1024 * 1024) /
                elapsedSeconds;
              downloadStats.set(progress.model_id, {
                lastUpdate: now,
                speed:
                  current.speed > 0
                    ? current.speed * 0.8 + Math.max(0, instantSpeed) * 0.2
                    : Math.max(0, instantSpeed),
                totalDownloaded: progress.downloaded,
              });
            }
          } else {
            downloadStats.set(progress.model_id, {
              lastUpdate: now,
              speed: 0,
              totalDownloaded: progress.downloaded,
            });
          }
          return {
            downloadProgress,
            downloadStats,
            modelStatus: "downloading",
          };
        });
      })
    );

    listeners.push(
      await listen<string>("model-download-complete", async (event) => {
        if (!isTranscriptionModelId(event.payload)) {
          return;
        }
        set((state) => ({
          ...withoutDownload(state, event.payload),
          modelStatus:
            state.modelStatus === "downloading"
              ? "unloaded"
              : state.modelStatus,
        }));
        await get().loadProfiles();
      })
    );

    listeners.push(
      await listen<unknown>("model-download-failed", (event) => {
        const parsed = z.string().safeParse(event.payload);
        if (!(parsed.success && isTranscriptionModelId(parsed.data))) {
          return;
        }
        set((state) => ({
          ...withoutDownload(state, parsed.data),
          error: "The model download failed. Check your connection and retry.",
          modelStatus: "error",
        }));
      })
    );

    return () => {
      for (const unlisten of listeners) {
        unlisten();
      }
    };
  },
}));
