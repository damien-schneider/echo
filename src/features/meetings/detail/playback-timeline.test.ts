import { describe, expect, it } from "bun:test";
import { turnSpan } from "@/features/meetings/detail/playback-timeline";

// 100 s of audio over a 500 px track: 5 px a second.
const track = { end: 500, scale: 5 };

describe("timeline turns", () => {
  it("places a turn by when it starts and how long it lasts", () => {
    expect(turnSpan({ endMs: 30_000, startMs: 10_000 }, track)).toEqual({
      width: 100,
      x: 50,
    });
  });

  it("cuts a turn off at the end of shorter audio", () => {
    expect(turnSpan({ endMs: 120_000, startMs: 90_000 }, track)).toEqual({
      width: 50,
      x: 450,
    });
  });

  it("drops turns that start after the audio ends", () => {
    expect(turnSpan({ endMs: 130_000, startMs: 110_000 }, track)).toBeNull();
  });

  it("keeps a very short turn 4 px wide", () => {
    expect(turnSpan({ endMs: 10_100, startMs: 10_000 }, track)?.width).toBe(4);
  });
});
