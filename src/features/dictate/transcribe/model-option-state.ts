import type { DownloadProgress } from "@/features/model-download/download-state";
import type { TranscriptionProfileStatus } from "@/lib/types";

const BYTES_PER_MB = 1024 * 1024;
const megabytes = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export type ModelOptionState =
  | { kind: "in-use" | "loading" | "missing" | "ready"; spec: string }
  | { kind: "downloading" | "paused"; percentage: number; spec: string };

interface ModelOptionInput {
  isLoading?: boolean;
  profile: TranscriptionProfileStatus;
  progress?: DownloadProgress;
}

const sizeSpec = (mb: number) => `${megabytes.format(mb)} MB`;
const partSpec = (doneMb: number, totalMb: number) =>
  `${megabytes.format(doneMb)} / ${sizeSpec(totalMb)}`;

/** What one model row shows: in use, ready, downloading, paused or not downloaded. */
export const modelOptionState = ({
  isLoading = false,
  profile,
  progress,
}: ModelOptionInput): ModelOptionState => {
  const size = sizeSpec(profile.download_size_mb);
  if (progress) {
    return {
      kind: "downloading",
      percentage: progress.percentage,
      spec: partSpec(
        progress.downloaded / BYTES_PER_MB,
        progress.total / BYTES_PER_MB || profile.download_size_mb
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
      percentage:
        (profile.partial_download_mb / profile.download_size_mb) * 100,
      spec: partSpec(profile.partial_download_mb, profile.download_size_mb),
    };
  }
  return { kind: "missing", spec: size };
};
