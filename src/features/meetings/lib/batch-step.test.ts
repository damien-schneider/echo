import { describe, expect, it } from "bun:test";
import { batchStep, recordedSources } from "@/features/meetings/lib/batch-step";
import type { MeetingBatchProgress } from "@/lib/types";

const progress = (
  source: string,
  phase: MeetingBatchProgress["phase"],
  [done, total] = [0, 0]
): MeetingBatchProgress => ({
  chunks_done: done,
  chunks_total: total,
  meeting_id: 1,
  phase,
  source,
});

describe("recordedSources", () => {
  it("lists the tracks the meeting kept, mic first", () => {
    expect(
      recordedSources({ mic_file_name: "a.wav", system_file_name: "b.wav" })
    ).toEqual(["mic", "system"]);
    expect(recordedSources({ mic_file_name: "a.wav" })).toEqual(["mic"]);
  });
});

describe("batchStep", () => {
  const both = ["mic", "system"] as const;

  it("waits for the first step before anything has started", () => {
    expect(batchStep({}, both)).toEqual({
      label: "Preparing the transcript…",
      percent: null,
      step: 1,
      total: 4,
    });
  });

  it("counts speaker detection, then transcription, for each track", () => {
    expect(batchStep({ mic: progress("mic", "diarizing") }, both)).toEqual({
      label: "Identifying speakers…",
      percent: null,
      step: 1,
      total: 4,
    });
    expect(
      batchStep({ mic: progress("mic", "transcribing", [16, 25]) }, both)
    ).toEqual({
      label: "Transcribing your mic…",
      percent: 64,
      step: 2,
      total: 4,
    });
  });

  it("moves to the call once the mic is done", () => {
    expect(
      batchStep(
        {
          mic: progress("mic", "done"),
          system: progress("system", "transcribing", [1, 4]),
        },
        both
      )
    ).toEqual({
      label: "Transcribing the call…",
      percent: 25,
      step: 4,
      total: 4,
    });
  });

  it("ends on the last step once every track is done", () => {
    expect(
      batchStep({ mic: progress("mic", "done") }, ["mic"] as const)
    ).toEqual({
      label: "Saving the transcript…",
      percent: null,
      step: 2,
      total: 2,
    });
  });
});
