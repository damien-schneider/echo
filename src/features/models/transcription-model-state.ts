import type { DownloadProgress } from "@/features/model-download/download-state";
import type {
  TranscriptionModelSize,
  TranscriptionProfileStatus,
} from "@/lib/types";
import {
  formatDownloadProgress,
  formatModelSize,
  megabytesFromBytes,
} from "@/lib/utils/format";

export type TranscriptionModelState =
  | {
      kind: "in-use" | "loading" | "missing" | "paused" | "ready";
      spec: string;
    }
  | { kind: "downloading"; percentage: number | null; spec: string };

interface TranscriptionModelInput {
  isLoading?: boolean;
  /** Download asked for, no progress yet: an amount-less line, not a dead button. */
  isStarting?: boolean;
  profile: TranscriptionProfileStatus;
  progress?: DownloadProgress;
}

export const transcriptionModelState = ({
  isLoading = false,
  isStarting = false,
  profile,
  progress,
}: TranscriptionModelInput): TranscriptionModelState => {
  const size = formatModelSize(profile.download_size_mb);
  if (progress) {
    return {
      kind: "downloading",
      percentage: progress.percentage,
      spec: formatDownloadProgress(
        megabytesFromBytes(progress.downloaded),
        megabytesFromBytes(progress.total) || profile.download_size_mb
      ),
    };
  }
  if (isStarting && !profile.is_downloaded) {
    return {
      kind: "downloading",
      percentage: null,
      spec: formatDownloadProgress(
        profile.partial_download_mb ?? 0,
        profile.download_size_mb
      ),
    };
  }
  if (profile.is_downloaded) {
    if (!profile.is_active) {
      return { kind: "ready", spec: size };
    }
    return { kind: isLoading ? "loading" : "in-use", spec: size };
  }
  if (profile.partial_download_mb !== null) {
    return {
      kind: "paused",
      spec: formatDownloadProgress(
        profile.partial_download_mb,
        profile.download_size_mb
      ),
    };
  }
  return { kind: "missing", spec: size };
};

/** The model being switched to, else the one in use; only a downloaded model can be either. */
export const pickedModelSize = (
  profiles: readonly TranscriptionProfileStatus[],
  switchingTo: TranscriptionModelSize | null
) => {
  const downloaded = profiles.filter((profile) => profile.is_downloaded);
  const picked =
    downloaded.find((profile) => profile.size === switchingTo) ??
    downloaded.find((profile) => profile.is_active);
  return picked?.size ?? null;
};
