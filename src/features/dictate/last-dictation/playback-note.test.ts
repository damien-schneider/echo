import { describe, expect, it } from "bun:test";
import { playbackNote } from "@/features/dictate/last-dictation/playback-note";

describe("the note above the last dictation", () => {
  it("gives the length until playback starts, then how far it is", () => {
    expect(playbackNote({ duration: 12, position: 0 })).toBe("0:12");
    expect(playbackNote({ duration: 12, position: 3.4 })).toBe("0:03 of 0:12");
  });

  it("leaves out a length that isn't known", () => {
    expect(playbackNote({ duration: 0, position: 3.4 })).toBe("0:03");
    expect(playbackNote({ duration: 0, position: 0 })).toBe("");
  });
});
