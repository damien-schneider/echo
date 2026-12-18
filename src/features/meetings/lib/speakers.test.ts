import { describe, expect, it } from "bun:test";
import {
  speakerCount,
  speakerLanes,
  speakerNamer,
  talkShare,
} from "@/features/meetings/lib/speakers";
import type { MeetingSegment } from "@/lib/types";

const line = (
  source: "mic" | "system",
  label: string,
  startMs: number
): MeetingSegment => ({
  audio_source: source,
  confidence: null,
  end_ms: startMs + 1000,
  id: startMs,
  meeting_id: 1,
  speaker_label: label,
  start_ms: startMs,
  text: "…",
});

const until = (segment: MeetingSegment, endMs: number): MeetingSegment => ({
  ...segment,
  end_ms: endMs,
});

describe("speakerNamer", () => {
  it("calls the one voice on the mic You, and call voices Speaker n", () => {
    const name = speakerNamer([
      line("mic", "Speaker 1", 0),
      line("system", "Guest 1", 1000),
      line("system", "Guest 2", 2000),
    ]);
    expect(name(line("mic", "Speaker 1", 0))).toBe("You");
    expect(name(line("system", "Guest 2", 0))).toBe("Speaker 2");
  });

  it("numbers several voices in the room after the call's speakers", () => {
    const name = speakerNamer([
      line("mic", "Speaker 1", 0),
      line("mic", "Speaker 2", 1000),
      line("system", "Guest 1", 2000),
      line("system", "Guest 2", 3000),
    ]);
    expect(name(line("system", "Guest 2", 0))).toBe("Speaker 2");
    expect(name(line("mic", "Speaker 1", 0))).toBe("Speaker 3");
    expect(name(line("mic", "Speaker 2", 0))).toBe("Speaker 4");
  });

  it("numbers room voices from 1 when no one is on the call", () => {
    const name = speakerNamer([
      line("mic", "Speaker 1", 0),
      line("mic", "Speaker 2", 1000),
    ]);
    expect(name(line("mic", "Speaker 2", 0))).toBe("Speaker 2");
  });

  it("keeps names someone gave a speaker", () => {
    const name = speakerNamer([line("system", "Léa", 0)]);
    expect(name(line("system", "Léa", 0))).toBe("Léa");
  });

  it("reads live lines, which carry no speaker number", () => {
    const name = speakerNamer([line("mic", "Speaker", 0)]);
    expect(name(line("mic", "Speaker", 0))).toBe("You");
    expect(name(line("system", "Guest", 0))).toBe("Speaker");
  });
});

describe("speakerCount", () => {
  it("counts each distinct voice once", () => {
    expect(
      speakerCount([
        line("mic", "Speaker 1", 0),
        line("mic", "Speaker 1", 2000),
        line("system", "Guest 1", 1000),
      ])
    ).toBe(2);
  });
});

describe("talkShare", () => {
  it("is the share of speech that came from the mic", () => {
    expect(
      talkShare([
        until(line("mic", "Speaker", 0), 4000),
        until(line("system", "Guest", 4000), 10_000),
      ])
    ).toBe(40);
  });

  it("is unknown until both the mic and the call have spoken", () => {
    expect(talkShare([until(line("mic", "Speaker", 0), 4000)])).toBeNull();
    expect(talkShare([])).toBeNull();
  });
});

describe("speakerLanes", () => {
  it("puts You first, then voices in the order they first spoke", () => {
    const lanes = speakerLanes([
      line("system", "Guest 2", 0),
      until(line("mic", "Speaker 1", 1000), 3000),
      line("system", "Guest 1", 4000),
      line("system", "Guest 2", 6000),
    ]);
    expect(lanes.map((lane) => lane.name)).toEqual([
      "You",
      "Speaker 2",
      "Speaker 1",
    ]);
    expect(lanes[1]?.turns).toEqual([
      { endMs: 1000, startMs: 0 },
      { endMs: 7000, startMs: 6000 },
    ]);
  });
});
