import { describe, expect, it } from "bun:test";
import { liveLines } from "@/features/meetings/live/live-lines";
import type { MeetingSegment } from "@/lib/types";

const final = (
  source: "mic" | "system",
  startMs: number,
  text: string
): MeetingSegment => ({
  audio_source: source,
  confidence: null,
  end_ms: startMs + 1000,
  id: 0,
  meeting_id: 1,
  speaker_label: source === "mic" ? "Speaker" : "Guest",
  start_ms: startMs,
  text,
});

describe("liveLines", () => {
  it("names speakers, orders lines by time and marks the line still being heard", () => {
    const lines = liveLines({
      interims: [
        {
          committedText: "Let's ship it",
          segmentStartMs: 725_000,
          source: "mic",
          tentativeText: "behind a flag",
        },
        null,
      ],
      segments: [
        final("system", 662_000, "so the island stays docked"),
        final("system", 680_000, "and the level line only shows"),
      ],
    });

    expect(
      lines.map((line) => [line.speaker, line.startMs, line.text, line.live])
    ).toEqual([
      ["Speaker", 662_000, "so the island stays docked", false],
      ["Speaker", 680_000, "and the level line only shows", false],
      ["You", 725_000, "Let's ship it behind a flag", true],
    ]);
  });

  it("skips live lines with nothing heard yet", () => {
    expect(
      liveLines({
        interims: [
          {
            committedText: "",
            segmentStartMs: 0,
            source: "mic",
            tentativeText: "",
          },
        ],
        segments: [],
      })
    ).toEqual([]);
  });
});
