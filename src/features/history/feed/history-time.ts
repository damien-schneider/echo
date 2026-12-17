import { dayKey } from "@/lib/utils/time-format";

const MS_PER_SECOND = 1000;
const WEEK_DAYS = 7;

export const dateOfSeconds = (seconds: number) =>
  new Date(seconds * MS_PER_SECOND);

const daysBefore = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() - days);

export interface WeekDay {
  count: number;
  date: number;
  isToday: boolean;
  key: string;
  /** "Tue", or "Today". */
  label: string;
  /** "Tuesday", or "Today", for screen readers. */
  longLabel: string;
}

/** The last seven days ending today, with how many entries each holds. */
export const weekActivity = (dates: readonly Date[], now: Date): WeekDay[] => {
  const counts = new Map<string, number>();
  for (const date of dates) {
    const key = dayKey(date);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Array.from({ length: WEEK_DAYS }, (_, index) => {
    const day = daysBefore(now, WEEK_DAYS - 1 - index);
    const isToday = index === WEEK_DAYS - 1;
    const key = dayKey(day);
    return {
      count: counts.get(key) ?? 0,
      date: day.getDate(),
      isToday,
      key,
      label: isToday
        ? "Today"
        : day.toLocaleDateString("en-US", { weekday: "short" }),
      longLabel: isToday
        ? "Today"
        : day.toLocaleDateString("en-US", { weekday: "long" }),
    };
  });
};
