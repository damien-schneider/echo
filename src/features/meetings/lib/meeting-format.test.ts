import { describe, expect, it } from "bun:test";
import {
  dayLabel,
  formatClock,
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

describe("formatClock", () => {
  it("reads minutes and seconds like a timer", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(768_000)).toBe("12:48");
    expect(formatClock(65_999)).toBe("1:05");
  });

  it("adds hours past the hour", () => {
    expect(formatClock(3_725_000)).toBe("1:02:05");
  });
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

describe("dayLabel", () => {
  const now = new Date("2026-12-17T15:00:00");

  it("names today and yesterday", () => {
    expect(dayLabel(new Date("2026-12-17T08:30:00"), now, "en-US")).toBe(
      "Today"
    );
    expect(dayLabel(new Date("2026-12-16T23:59:00"), now, "en-US")).toBe(
      "Yesterday"
    );
  });

  it("names the weekday within the last week", () => {
    expect(dayLabel(new Date("2026-12-14T10:00:00"), now, "en-US")).toBe(
      "Monday"
    );
  });

  it("gives the date for older days, and the year when it differs", () => {
    expect(dayLabel(new Date("2026-12-09T14:00:00"), now, "en-US")).toBe(
      "Dec 9"
    );
    expect(dayLabel(new Date("2025-12-09T14:00:00"), now, "en-US")).toBe(
      "Dec 9, 2025"
    );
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
      { locale: "en-US", now }
    );

    expect(
      groups.map((group) => [group.label, group.meetings.map((m) => m.id)])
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
