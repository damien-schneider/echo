import type { TranscriptionProfileStatus } from "@/lib/types";
import { formatModelSize } from "@/lib/utils/format";

export interface PolishSource {
  downloadingPercent: number | null;
  id: string;
  isActive: boolean;
  isDownloaded: boolean;
  name: string;
  partialMb: number | null;
  sizeMb: number;
}

export interface MeetingSource {
  id: string;
  name: string;
  /** Meetings still work without it, so it may go while in use. */
  optional: boolean;
  progress: number | null;
  role: string;
  status: {
    download_size_mb: number;
    downloaded: boolean;
    downloading: boolean;
    partial_download_mb: number | null;
  } | null;
}

export interface StorageSources {
  meeting: MeetingSource[];
  polish: PolishSource[];
  transcription: (TranscriptionProfileStatus & {
    downloadingPercent?: number | null;
  })[];
}

export type StorageKind = "transcription" | "polish" | "meeting";
export type StorageAction = "remove" | "resume" | "download";
export type StorageTone =
  | "fg-1"
  | "chart-2"
  | "chart-3"
  | "chart-4"
  | "chart-5";

export interface StorageEntry {
  action: StorageAction | null;
  description: string;
  diskMb: number;
  id: string;
  kind: StorageKind;
  name: string;
  progress: number | null;
  state: "stored" | "partial" | "downloading" | "missing";
  tone: StorageTone;
  totalMb: number;
}

interface Candidate {
  activeName: string | null;
  downloaded: boolean;
  downloadingPercent: number | null;
  id: string;
  inUse: boolean;
  kind: StorageKind;
  name: string;
  partialMb: number | null;
  removableInUse: boolean;
  role: string;
  totalMb: number;
}

const STORED_TONES = ["fg-1", "chart-2", "chart-3", "chart-4"] as const;
const PENDING_TONE = "chart-5";

const transcriptionCandidates = (
  profiles: StorageSources["transcription"]
): Candidate[] => {
  const active = profiles.find((profile) => profile.is_active);
  return profiles.map((profile) => ({
    activeName: active?.label ?? null,
    downloaded: profile.is_downloaded,
    downloadingPercent: profile.downloadingPercent ?? null,
    id: profile.size,
    inUse: profile.is_active,
    kind: "transcription",
    name: profile.label,
    partialMb: profile.partial_download_mb,
    removableInUse: false,
    role: "Transcribes your dictations.",
    totalMb: profile.download_size_mb,
  }));
};

const polishCandidates = (models: PolishSource[]): Candidate[] => {
  const active = models.find((model) => model.isActive);
  return models.map((model) => ({
    activeName: active?.name ?? null,
    downloaded: model.isDownloaded,
    downloadingPercent: model.downloadingPercent,
    id: model.id,
    inUse: model.isActive,
    kind: "polish",
    name: model.name,
    partialMb: model.partialMb,
    removableInUse: false,
    role: "Clean up in Dictate, Polish and Chat.",
    totalMb: model.sizeMb,
  }));
};

const meetingCandidates = (models: MeetingSource[]): Candidate[] =>
  models.flatMap(({ id, name, optional, progress, role, status }) =>
    status
      ? [
          {
            activeName: null,
            downloaded: status.downloaded,
            downloadingPercent: status.downloading ? (progress ?? 0) : null,
            id,
            inUse: true,
            kind: "meeting" as const,
            name,
            partialMb: status.partial_download_mb,
            removableInUse: optional,
            role,
            totalMb: status.download_size_mb,
          },
        ]
      : []
  );

type Placed = Omit<StorageEntry, "tone">;

const toGo = (candidate: Candidate, diskMb: number) =>
  formatModelSize(candidate.totalMb - diskMb);

const storedEntry = (candidate: Candidate): Placed => {
  const unusedReason = candidate.activeName
    ? `Not used since you switched to ${candidate.activeName}.`
    : "Not in use.";
  const isRemovable = !candidate.inUse || candidate.removableInUse;
  return {
    action: isRemovable ? "remove" : null,
    description: candidate.inUse ? candidate.role : unusedReason,
    diskMb: candidate.totalMb,
    id: candidate.id,
    kind: candidate.kind,
    name: candidate.name,
    progress: null,
    state: "stored",
    totalMb: candidate.totalMb,
  };
};

const placeCandidate = (candidate: Candidate): Placed | null => {
  const base = {
    id: candidate.id,
    kind: candidate.kind,
    name: candidate.name,
    totalMb: candidate.totalMb,
  };
  if (candidate.downloadingPercent !== null) {
    const diskMb = Math.round(
      (candidate.totalMb * candidate.downloadingPercent) / 100
    );
    return {
      ...base,
      action: null,
      description: `Downloading, ${toGo(candidate, diskMb)} to go.`,
      diskMb,
      progress: candidate.downloadingPercent,
      state: "downloading",
    };
  }
  if (candidate.downloaded) {
    return storedEntry(candidate);
  }
  if (candidate.partialMb !== null) {
    return {
      ...base,
      action: "resume",
      description: `Download paused, ${toGo(candidate, candidate.partialMb)} to go.`,
      diskMb: candidate.partialMb,
      progress: null,
      state: "partial",
    };
  }
  if (candidate.inUse && candidate.kind === "transcription") {
    return {
      ...base,
      action: "download",
      description: "Dictation needs it. It is not downloaded yet.",
      diskMb: 0,
      progress: null,
      state: "missing",
    };
  }
  return null;
};

const rank = (entry: Placed, inUse: boolean) => {
  if (entry.state !== "stored") {
    return 2;
  }
  return inUse ? 0 : 1;
};

/** Every model file on disk (and the active one still missing), in-use first. */
export const buildStorageEntries = (
  sources: StorageSources
): StorageEntry[] => {
  const candidates = [
    ...polishCandidates(sources.polish),
    ...transcriptionCandidates(sources.transcription),
    ...meetingCandidates(sources.meeting),
  ];
  const placed = candidates.flatMap((candidate) => {
    const entry = placeCandidate(candidate);
    return entry ? [{ entry, rank: rank(entry, candidate.inUse) }] : [];
  });
  const ordered = placed
    .toSorted((a, b) => a.rank - b.rank)
    .map(({ entry }) => entry);
  let storedIndex = 0;
  return ordered.map((entry) => {
    if (entry.state !== "stored") {
      return { ...entry, tone: PENDING_TONE };
    }
    const tone = STORED_TONES[storedIndex % STORED_TONES.length] ?? "fg-1";
    storedIndex += 1;
    return { ...entry, tone };
  });
};

const isOnDisk = (entry: StorageEntry) => entry.state !== "missing";
const isPending = (entry: StorageEntry) =>
  entry.state === "partial" || entry.state === "downloading";

export const summarizeStorage = (entries: StorageEntry[]) => {
  const pending = entries.filter(isPending);
  const [firstPending] = pending;
  const pendingCaption =
    pending.length === 1 && firstPending
      ? `When ${firstPending.name} finishes`
      : "When downloads finish";
  return {
    pendingCaption: pending.length > 0 ? pendingCaption : null,
    pendingMb: pending.reduce(
      (sum, entry) => sum + entry.totalMb - entry.diskMb,
      0
    ),
    usedMb: entries
      .filter(isOnDisk)
      .reduce((sum, entry) => sum + entry.diskMb, 0),
  };
};

/** 4236 → { value: "4.2", unit: "GB" } for a Doto figure with its unit beside it. */
export const splitSize = (sizeMb: number) => {
  if (sizeMb <= 0) {
    return { unit: "MB", value: "0" };
  }
  const formatted = formatModelSize(sizeMb);
  const space = formatted.lastIndexOf(" ");
  return {
    unit: formatted.slice(space + 1),
    value: formatted.slice(0, space),
  };
};
