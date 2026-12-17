import { describe, expect, it } from "bun:test";
import {
  formatLength,
  groupMeetingsByDay,
  timelineTicks,
} from "@/features/meetings/lib/meeting-format";
import type { Meeting } from "@/lib/types";

const at = (iso: string) => new Date(iso).getTime() / 1000;

const meeting = (id: number, iso: string): Meeting => ({
  id,
  start_time: at(iso),
  status: "complete",
  title: `Meeting ${id}`,
});

describe("formatLength", () => {
  it("counts whole minutes, never below one", () => {
    expect(formatLength(14 * 60_000 + 20_000)).toBe("14 min");
    expect(formatLength(5000)).toBe("1 min");
  });

  it("names hours for long meetings", () => {
    expect(formatLength(72 * 60_000)).toBe("1 h 12 min");
    expect(formatLength(120 * 60_000)).toBe("2 h");
  });

  it("says nothing when the length is unknown", () => {
    expect(formatLength(null)).toBeNull();
    expect(formatLength(undefined)).toBeNull();
  });
});

describe("groupMeetingsByDay", () => {
  it("keeps the newest first and groups meetings of the same day", () => {
    const now = new Date("2026-12-17T15:00:00");
    const groups = groupMeetingsByDay(
      [
        meeting(4, "2026-12-17T09:48:00"),
        meeting(3, "2026-12-17T08:30:00"),
        meeting(2, "2026-12-16T16:15:00"),
        meeting(1, "2026-12-14T10:00:00"),
      ],
      now
    );

    expect(
      groups.map((group) => [group.label, group.items.map((m) => m.id)])
    ).toEqual([
      ["Today", [4, 3]],
      ["Yesterday", [2]],
      ["Monday", [1]],
    ]);
  });
});

describe("timelineTicks", () => {
  it("marks round minutes, at most five of them", () => {
    expect(timelineTicks(42 * 60_000)).toEqual([0, 10, 20, 30, 40]);
    expect(timelineTicks(12.8 * 60_000)).toEqual([0, 5, 10]);
    expect(timelineTicks(90_000)).toEqual([0, 1]);
  });
});
