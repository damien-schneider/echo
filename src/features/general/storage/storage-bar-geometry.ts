import type {
  StorageEntry,
  StorageTone,
} from "@/features/general/storage/storage-entries";

export interface StorageBarSegment {
  /** Pixels already on disk; equals width unless the download is unfinished. */
  done: number;
  id: string;
  pending: boolean;
  tone: StorageTone;
  width: number;
  x: number;
}

interface StorageBarInput {
  entries: StorageEntry[];
  gap: number;
  width: number;
}

/** Lays models out along the bar by size; unfinished downloads take their full size. */
export const storageBarSegments = ({
  entries,
  gap,
  width,
}: StorageBarInput): StorageBarSegment[] => {
  const shown = entries.filter((entry) => entry.state !== "missing");
  const total = shown.reduce((sum, entry) => sum + entry.totalMb, 0);
  const room = width - gap * (shown.length - 1);
  if (total <= 0 || room <= 0) {
    return [];
  }
  const pixelsPerMb = room / total;
  let x = 0;
  return shown.map((entry) => {
    const segmentWidth = entry.totalMb * pixelsPerMb;
    const segment = {
      done: entry.diskMb * pixelsPerMb,
      id: entry.id,
      pending: entry.state !== "stored",
      tone: entry.tone,
      width: segmentWidth,
      x,
    };
    x += segmentWidth + gap;
    return segment;
  });
};
