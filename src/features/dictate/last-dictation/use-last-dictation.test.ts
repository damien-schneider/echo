import { describe, expect, it } from "bun:test";
import {
  lastDictationOf,
  lastRecordingOf,
} from "@/features/dictate/last-dictation/use-last-dictation";
import type { HistoryEntry } from "@/features/history/feed/history-schemas";
import { LOADING, loaded, loadFailed } from "@/lib/async/load-state";

const entry = (id: number, timestamp: number): HistoryEntry => ({
  file_name: `echo-${id}.wav`,
  id,
  saved: false,
  timestamp,
  title: "",
  transcription_text: "Hello",
});

describe("last dictation", () => {
  it("picks the newest dictation whatever the order", () => {
    const result = lastDictationOf(
      loaded([entry(1, 100), entry(3, 300), entry(2, 200)])
    );
    expect(result).toEqual(loaded(entry(3, 300)));
  });

  it("is ready with nothing when History is empty", () => {
    expect(lastDictationOf(loaded([]))).toEqual(loaded(null));
  });

  it("keeps a failed load as a failure, not as nothing", () => {
    expect(lastDictationOf(loadFailed("disk"))).toEqual(loadFailed("disk"));
    expect(lastDictationOf(LOADING)).toEqual(LOADING);
  });
});

describe("last recording", () => {
  const last = loaded(entry(3, 300));
  const ready = {
    duration: 6,
    src: "asset://echo-3.wav",
    status: "ready",
  } as const;

  it("waits, in the player's place, for the dictation and then its recording", () => {
    expect(lastRecordingOf(LOADING, undefined)).toEqual({ status: "pending" });
    expect(lastRecordingOf(last, undefined)).toEqual({ status: "pending" });
  });

  it("plays the newest dictation's recording once it is read", () => {
    expect(lastRecordingOf(last, ready)).toEqual({
      duration: 6,
      entryId: 3,
      src: "asset://echo-3.wav",
      status: "ready",
    });
  });

  it("says when there is no dictation, or its recording is gone", () => {
    expect(lastRecordingOf(loaded(null), undefined)).toEqual({
      status: "none",
    });
    expect(lastRecordingOf(last, { status: "missing" })).toEqual({
      status: "missing",
    });
  });

  it("keeps a failed load as a failure", () => {
    expect(lastRecordingOf(loadFailed("disk"), undefined)).toEqual({
      detail: "disk",
      status: "error",
    });
  });
});
