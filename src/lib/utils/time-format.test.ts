import { describe, expect, it } from "bun:test";
import {
  dateOfUnixSeconds,
  dayLabel,
  daysBefore,
  formatClock,
  formatClockMs,
  groupByDay,
} from "@/lib/utils/time-format";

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

describe("grouping by day", () => {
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

  it("gives no groups for no items", () => {
    expect(groupByDay([], (date: Date) => date, now)).toEqual([]);
  });
});

describe("clock readings", () => {
  it("reads minutes and padded seconds", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(4.6)).toBe("0:04");
    expect(formatClock(768)).toBe("12:48");
  });

  it("adds hours past the hour", () => {
    expect(formatClock(3725)).toBe("1:02:05");
  });

  it("reads an unknown length as zero", () => {
    expect(formatClock(Number.NaN)).toBe("0:00");
    expect(formatClock(Number.POSITIVE_INFINITY)).toBe("0:00");
  });
});

describe("backend times", () => {
  it("reads lengths in milliseconds like a clock", () => {
    expect(formatClockMs(42 * 60_000 + 10_000)).toBe("42:10");
    expect(formatClockMs(999)).toBe("0:00");
  });

  it("turns Unix seconds into a date", () => {
    expect(dateOfUnixSeconds(1_700_000_000).getTime()).toBe(1_700_000_000_000);
  });

  it("steps back whole calendar days to midnight", () => {
    expect(daysBefore(at(17, 10), 3)).toEqual(new Date(2026, 11, 14));
  });
});
