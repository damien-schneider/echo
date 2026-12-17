import { describe, expect, it } from "bun:test";
import {
  dayLabel,
  groupByDay,
  playbackTime,
  weekActivity,
} from "@/features/history/feed/history-time";

const now = new Date(2026, 11, 17, 10, 30);
const at = (day: number, hour = 9, month = 11, year = 2026) =>
  new Date(year, month, day, hour);

describe("day labels", () => {
  it("names today and yesterday", () => {
    expect(dayLabel(at(17, 0), now)).toBe("Today");
    expect(dayLabel(at(16, 23), now)).toBe("Yesterday");
  });

  it("names the weekday within the last week", () => {
    expect(dayLabel(at(14), now)).toBe("Monday");
    expect(dayLabel(at(11), now)).toBe("Friday");
  });

  it("gives the date beyond a week, with the year only when it differs", () => {
    expect(dayLabel(at(10), now)).toBe("December 10");
    expect(dayLabel(at(30, 9, 11, 2025), now)).toBe("December 30, 2025");
  });
});

describe("grouping entries by day", () => {
  it("keeps the order and starts a group at each new day", () => {
    const dates = [at(17, 10), at(17, 8), at(16, 18), at(12)];

    const groups = groupByDay(dates, (date) => date, now);

    expect(groups.map((group) => group.label)).toEqual([
      "Today",
      "Yesterday",
      "Saturday",
    ]);
    expect(groups[0]?.items).toHaveLength(2);
  });

  it("gives no groups for no entries", () => {
    expect(groupByDay([], (date: Date) => date, now)).toEqual([]);
  });
});

describe("the week strip", () => {
  it("covers the six days before today, then today", () => {
    const week = weekActivity([], now);

    expect(week.map((day) => day.label)).toEqual([
      "Fri",
      "Sat",
      "Sun",
      "Mon",
      "Tue",
      "Wed",
      "Today",
    ]);
    expect(week.map((day) => day.date)).toEqual([11, 12, 13, 14, 15, 16, 17]);
    expect(week.at(-1)?.isToday).toBe(true);
  });

  it("counts each day's entries and ignores older ones", () => {
    const week = weekActivity([at(17), at(17, 8), at(15), at(2)], now);

    expect(week.map((day) => day.count)).toEqual([0, 0, 0, 0, 1, 0, 2]);
  });
});

describe("playback time", () => {
  it("reads minutes and padded seconds", () => {
    expect(playbackTime(4.6)).toBe("0:04");
    expect(playbackTime(754)).toBe("12:34");
  });

  it("reads an unknown length as zero", () => {
    expect(playbackTime(Number.NaN)).toBe("0:00");
    expect(playbackTime(Number.POSITIVE_INFINITY)).toBe("0:00");
  });
});
