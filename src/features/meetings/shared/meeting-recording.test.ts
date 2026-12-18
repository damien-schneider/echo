import { describe, expect, it } from "bun:test";
import { missingAudioLabel } from "@/features/meetings/shared/meeting-recording";
import { LOADING, loaded } from "@/lib/async/load-state";

describe("a meeting's missing audio", () => {
  it("names why there is nothing to play", () => {
    expect(missingAudioLabel(loaded(null))).toBe("Audio not kept");
    expect(missingAudioLabel({ detail: "gone", status: "error" })).toBe(
      "Audio not found"
    );
  });

  it("says nothing while the recording may still be found", () => {
    expect(missingAudioLabel(LOADING)).toBeNull();
    expect(missingAudioLabel(loaded("asset://meeting.wav"))).toBeNull();
  });
});
