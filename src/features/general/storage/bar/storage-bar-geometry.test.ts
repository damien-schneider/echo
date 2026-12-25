import { describe, expect, it } from "bun:test";
import { storageBarSegments } from "@/features/general/storage/bar/storage-bar-geometry";
import type { StorageEntry } from "@/features/general/storage/storage-entries";

const entry = (overrides: Partial<StorageEntry>): StorageEntry => ({
  action: null,
  description: "",
  diskMb: 100,
  id: "model",
  kind: "transcription",
  name: "Model",
  progress: null,
  state: "stored",
  tone: "fg-1",
  totalMb: 100,
  ...overrides,
});

describe("storage bar", () => {
  it("shares the width by size, with a gap between segments", () => {
    const segments = storageBarSegments({
      entries: [
        entry({ diskMb: 300, id: "a", totalMb: 300 }),
        entry({ diskMb: 100, id: "b", tone: "chart-2", totalMb: 100 }),
      ],
      gap: 4,
      width: 404,
    });
    expect(segments).toEqual([
      { done: 300, id: "a", pending: false, tone: "fg-1", width: 300, x: 0 },
      {
        done: 100,
        id: "b",
        pending: false,
        tone: "chart-2",
        width: 100,
        x: 304,
      },
    ]);
  });

  it("reserves the full size of a paused download and fills what is done", () => {
    const [segment] = storageBarSegments({
      entries: [entry({ diskMb: 25, state: "partial", totalMb: 100 })],
      gap: 3,
      width: 200,
    });
    expect(segment).toMatchObject({ done: 50, pending: true, width: 200 });
  });

  it("draws nothing for missing models or before the bar has a width", () => {
    expect(
      storageBarSegments({
        entries: [entry({ diskMb: 0, state: "missing" })],
        gap: 3,
        width: 200,
      })
    ).toEqual([]);
    expect(
      storageBarSegments({ entries: [entry({})], gap: 3, width: 0 })
    ).toEqual([]);
  });
});
