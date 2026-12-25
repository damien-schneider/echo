import { describe, expect, it } from "bun:test";
import {
  buildStorageEntries,
  type StorageSources,
  splitSize,
  summarizeStorage,
} from "@/features/general/storage/storage-entries";

const profile = (
  overrides: Partial<StorageSources["transcription"][number]> = {}
) => ({
  description: "",
  download_size_mb: 574,
  is_active: false,
  is_downloaded: false,
  is_downloading: false,
  is_recommended: false,
  label: "Medium",
  memory_mb: 857,
  model_name: "Whisper Large v3 Turbo",
  partial_download_mb: null,
  size: "medium" as const,
  ...overrides,
});

const polish = (overrides: Partial<StorageSources["polish"][number]> = {}) => ({
  downloadingPercent: null,
  id: "polish-qwen3",
  isActive: true,
  isDownloaded: true,
  name: "Qwen3 4B",
  partialMb: null,
  sizeMb: 2500,
  ...overrides,
});

const sources = (overrides: Partial<StorageSources> = {}): StorageSources => ({
  meeting: [],
  polish: [polish()],
  transcription: [
    profile({ is_active: true, is_downloaded: true }),
    profile({
      download_size_mb: 190,
      is_downloaded: true,
      label: "Small",
      size: "small",
    }),
    profile({
      download_size_mb: 1080,
      label: "Large",
      partial_download_mb: 472,
      size: "large",
    }),
  ],
  ...overrides,
});

describe("storage entries", () => {
  it("lists models in use first, then unused ones, then paused downloads", () => {
    const entries = buildStorageEntries(sources());
    expect(entries.map((entry) => entry.name)).toEqual([
      "Qwen3 4B",
      "Medium",
      "Small",
      "Large",
    ]);
  });

  it("says what each model does, and offers Remove only for unused ones", () => {
    const entries = buildStorageEntries(sources());
    expect(
      entries.map((entry) => [entry.description, entry.action, entry.diskMb])
    ).toEqual([
      ["Clean up in Dictate, Polish and Chat.", null, 2500],
      ["Transcribes your dictations.", null, 574],
      ["Not used since you switched to Medium.", "remove", 190],
      ["Download paused, 608 MB to go.", "resume", 472],
    ]);
  });

  it("leaves models that are not on disk out, except a missing active one", () => {
    const entries = buildStorageEntries(
      sources({
        polish: [polish({ isActive: false, isDownloaded: false })],
        transcription: [profile({ is_active: true })],
      })
    );
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      action: "download",
      diskMb: 0,
      name: "Medium",
      state: "missing",
    });
  });

  it("follows a running download", () => {
    const [entry] = buildStorageEntries(
      sources({
        polish: [],
        transcription: [
          profile({ download_size_mb: 1000, downloadingPercent: 25 }),
        ],
      })
    );
    expect(entry).toMatchObject({
      action: null,
      diskMb: 250,
      progress: 25,
      state: "downloading",
    });
    expect(entry?.description).toBe("Downloading, 750 MB to go.");
  });

  it("gives stored models their own colour and pending ones the download colour", () => {
    const tones = buildStorageEntries(sources()).map((entry) => entry.tone);
    expect(tones).toEqual(["fg-1", "chart-2", "chart-3", "chart-5"]);
  });

  it("describes meeting models and lets the optional one go", () => {
    const entries = buildStorageEntries(
      sources({
        meeting: [
          {
            id: "diarization-sortformer",
            name: "Sortformer",
            optional: false,
            progress: null,
            role: "Tells speakers apart in Meetings.",
            status: {
              download_size_mb: 470,
              downloaded: true,
              downloading: false,
              partial_download_mb: null,
            },
          },
          {
            id: "meeting-voxtral-realtime",
            name: "Voxtral Realtime",
            optional: true,
            progress: null,
            role: "Transcribes meetings live.",
            status: {
              download_size_mb: 2831,
              downloaded: true,
              downloading: false,
              partial_download_mb: null,
            },
          },
        ],
        polish: [],
        transcription: [],
      })
    );
    expect(entries.map((entry) => [entry.name, entry.action])).toEqual([
      ["Sortformer", null],
      ["Voxtral Realtime", "remove"],
    ]);
  });
});

describe("storage summary", () => {
  it("adds up what is on disk and what paused downloads still need", () => {
    const summary = summarizeStorage(buildStorageEntries(sources()));
    expect(summary).toEqual({
      pendingCaption: "When Large finishes",
      pendingMb: 608,
      usedMb: 3736,
    });
  });

  it("has nothing pending when every model is complete", () => {
    const summary = summarizeStorage(
      buildStorageEntries(sources({ transcription: [] }))
    );
    expect(summary.pendingMb).toBe(0);
    expect(summary.pendingCaption).toBeNull();
  });

  it("splits a size into its figure and unit", () => {
    expect(splitSize(4236)).toEqual({ unit: "GB", value: "4.2" });
    expect(splitSize(608)).toEqual({ unit: "MB", value: "608" });
    expect(splitSize(0)).toEqual({ unit: "MB", value: "0" });
  });
});
