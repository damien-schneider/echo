import type { DownloadProgress } from "@/features/model-download/download-state";
import { profilesOf, useModelStore } from "@/stores/model-store";

export interface TranscriptionReadiness {
  downloading: boolean;
  known: boolean;
  progress: DownloadProgress | undefined;
  ready: boolean;
  resolve: () => Promise<void>;
  resolveLabel: string;
}

/** Whether a transcription model is ready, and the one step that makes it so. */
export const useTranscriptionReadiness = (): TranscriptionReadiness => {
  const known = useModelStore((s) => s.profiles.status === "ready");
  const profiles = useModelStore(profilesOf);
  const downloadProgress = useModelStore((s) => s.downloadProgress);
  const selectProfile = useModelStore((s) => s.selectProfile);
  const active = profiles.find((profile) => profile.is_active);
  const downloadedFallback = profiles.find((profile) => profile.is_downloaded);
  const target = downloadedFallback ?? active;
  return {
    downloading: active?.is_downloading ?? false,
    known,
    progress: active ? downloadProgress.get(active.size) : undefined,
    ready: active?.is_downloaded ?? false,
    // Failures land in the model store's `error`, which the model list shows.
    resolve: (): Promise<void> =>
      target
        ? selectProfile(target.size).catch(() => undefined)
        : Promise.resolve(),
    resolveLabel: downloadedFallback
      ? `Use ${downloadedFallback.label}`
      : "Download model",
  };
};
