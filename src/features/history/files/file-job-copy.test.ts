import { describe, expect, it } from "bun:test";
import {
  failureCopy,
  jobPercent,
  jobStatusLine,
} from "@/features/history/files/file-job-copy";
import type { FileTranscriptionItem } from "@/stores/file-transcription-store";

const job = (
  overrides: Partial<FileTranscriptionItem> = {}
): FileTranscriptionItem => ({
  fileName: "standup.wav",
  id: "1",
  message: "Transcribing 6m 0s of audio... (12s elapsed)",
  progress: -1,
  status: "transcribing",
  timestamp: 0,
  ...overrides,
});

describe("a file job's status line", () => {
  it("shows the backend's progress with a real ellipsis", () => {
    expect(jobStatusLine(job())).toEqual({
      text: "Transcribing 6m 0s of audio… (12s elapsed)",
      tone: "progress",
    });
  });

  it("says the transcript went to History", () => {
    expect(jobStatusLine(job({ status: "complete", text: "Hi" }))).toEqual({
      text: "Saved to History",
      tone: "done",
    });
  });

  it("warns when the transcript could not be saved", () => {
    const warning = "Transcribed, but the transcript was not saved to history";
    expect(
      jobStatusLine(job({ error: warning, status: "complete" })).tone
    ).toBe("problem");
  });

  it("turns known failures into advice", () => {
    expect(
      failureCopy(
        "Failed to extract audio: no stream. Make sure FFmpeg is installed."
      )
    ).toBe("Couldn’t extract the audio. Install FFmpeg, then drop it again.");
    expect(failureCopy("No speech detected in the audio")).toBe(
      "No speech in this file."
    );
    expect(failureCopy("Audio file contains no audible content")).toBe(
      "No speech in this file."
    );
  });

  it("keeps the backend's reason for failures it doesn't know", () => {
    expect(
      jobStatusLine(
        job({ error: "Transcription failed: timeout", status: "error" })
      )
    ).toEqual({ text: "Transcription failed: timeout", tone: "problem" });
  });
});

describe("a file job's percentage", () => {
  it("shows only while the backend reports how far along it is", () => {
    expect(jobPercent(job({ progress: 0.424 }))).toBe("42%");
    expect(jobPercent(job())).toBeNull();
    expect(jobPercent(job({ progress: 1, status: "complete" }))).toBeNull();
  });
});
