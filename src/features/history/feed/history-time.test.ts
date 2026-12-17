import { describe, expect, it } from "bun:test";
import { weekActivity } from "@/features/history/feed/history-time";

const now = new Date(2026, 11, 17, 10, 30);
const at = (day: number, hour = 9, month = 11, year = 2026) =>
  new Date(year, month, day, hour);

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
