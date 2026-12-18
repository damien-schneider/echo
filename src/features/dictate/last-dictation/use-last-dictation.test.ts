import { describe, expect, it } from "bun:test";
import { lastDictationOf } from "@/features/dictate/last-dictation/use-last-dictation";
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
