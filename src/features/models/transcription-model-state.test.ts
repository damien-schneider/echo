import { describe, expect, it } from "bun:test";
import { transcriptionModelState } from "@/features/models/transcription-model-state";
import type { TranscriptionProfileStatus } from "@/lib/types";

const profile = (
  overrides: Partial<TranscriptionProfileStatus>
): TranscriptionProfileStatus => ({
  description: "Balanced.",
  download_size_mb: 574,
  is_active: false,
  is_downloaded: true,
  is_downloading: false,
  is_recommended: false,
  label: "Medium",
  memory_mb: 900,
  partial_download_mb: null,
  size: "medium",
  ...overrides,
});

const MB = 1_000_000;

describe("a transcription model", () => {
  it("is in use when active and downloaded", () => {
    expect(
      transcriptionModelState({ profile: profile({ is_active: true }) })
    ).toEqual({
      kind: "in-use",
      spec: "574 MB",
    });
  });

  it("is loading while the active model loads into memory", () => {
    expect(
      transcriptionModelState({
        isLoading: true,
        profile: profile({ is_active: true }),
      }).kind
    ).toBe("loading");
  });

  it("shows live progress while it downloads", () => {
    expect(
      transcriptionModelState({
        profile: profile({ is_downloaded: false }),
        progress: {
          downloaded: 356 * MB,
          model_id: "medium",
          percentage: 62,
          total: 574 * MB,
        },
      })
    ).toEqual({ kind: "downloading", percentage: 62, spec: "356 / 574 MB" });
  });

  it("is paused when part of it is on disk and nothing downloads", () => {
    expect(
      transcriptionModelState({
        profile: profile({
          download_size_mb: 1080,
          is_downloaded: false,
          partial_download_mb: 472,
        }),
      })
    ).toEqual({
      kind: "paused",
      spec: "0.5 / 1.1 GB",
    });
  });

  it("offers a download when nothing is on disk", () => {
    expect(
      transcriptionModelState({ profile: profile({ is_downloaded: false }) })
    ).toEqual({ kind: "missing", spec: "574 MB" });
  });

  it("is ready to use when downloaded but not active", () => {
    expect(transcriptionModelState({ profile: profile({}) }).kind).toBe(
      "ready"
    );
  });

  it("shows a download starting before the first progress arrives", () => {
    expect(
      transcriptionModelState({
        isStarting: true,
        profile: profile({ is_downloaded: false, partial_download_mb: 172 }),
      })
    ).toEqual({ kind: "downloading", percentage: null, spec: "172 / 574 MB" });
  });
});
