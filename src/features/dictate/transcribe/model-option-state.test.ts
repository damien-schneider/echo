import { describe, expect, it } from "bun:test";
import { modelOptionState } from "@/features/dictate/transcribe/model-option-state";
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
  model_name: "Whisper Large v3 Turbo",
  partial_download_mb: null,
  size: "medium",
  ...overrides,
});

const MB = 1024 * 1024;

describe("a transcription model option", () => {
  it("is in use when active and downloaded", () => {
    expect(modelOptionState({ profile: profile({ is_active: true }) })).toEqual(
      {
        kind: "in-use",
        spec: "574 MB",
      }
    );
  });

  it("is loading while the active model loads into memory", () => {
    expect(
      modelOptionState({
        isLoading: true,
        profile: profile({ is_active: true }),
      }).kind
    ).toBe("loading");
  });

  it("shows live progress while it downloads", () => {
    expect(
      modelOptionState({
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
      modelOptionState({
        profile: profile({
          download_size_mb: 1080,
          is_downloaded: false,
          partial_download_mb: 472,
        }),
      })
    ).toEqual({
      kind: "paused",
      percentage: (472 / 1080) * 100,
      spec: "472 / 1,080 MB",
    });
  });

  it("offers a download when nothing is on disk", () => {
    expect(
      modelOptionState({ profile: profile({ is_downloaded: false }) })
    ).toEqual({ kind: "missing", spec: "574 MB" });
  });

  it("is ready to use when downloaded but not active", () => {
    expect(modelOptionState({ profile: profile({}) }).kind).toBe("ready");
  });
});
