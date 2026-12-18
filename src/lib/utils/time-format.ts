const MS_PER_SECOND = 1000;
const MS_PER_DAY = 86_400_000;
export const WEEK_DAYS = 7;

const pad2 = (value: number) => String(value).padStart(2, "0");

/** Local calendar day, e.g. "2026-12-17". */
export const dayKey = (date: Date) =>
  `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;

export const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** Midnight `days` calendar days before `date`. */
export const daysBefore = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() - days);

/** Backend timestamps are Unix seconds. */
export const dateOfUnixSeconds = (seconds: number) =>
  new Date(seconds * MS_PER_SECOND);

const daysBetween = (earlier: Date, later: Date) =>
  Math.round(
    (startOfDay(later).getTime() - startOfDay(earlier).getTime()) / MS_PER_DAY
  );

/** Today, Yesterday, a weekday within the week, then a date. */
export const dayLabel = (date: Date, now: Date) => {
  const age = daysBetween(date, now);
  if (age === 0) {
    return "Today";
  }
  if (age === 1) {
    return "Yesterday";
  }
  if (age > 1 && age < WEEK_DAYS) {
    return date.toLocaleDateString("en-US", { weekday: "long" });
  }
  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
};

export interface DayGroup<T> {
  items: T[];
  key: string;
  label: string;
}

/** Groups items (already newest first) by their local day, keeping order. */
export const groupByDay = <T>(
  items: readonly T[],
  dateOf: (item: T) => Date,
  now: Date
): DayGroup<T>[] => {
  const groups: DayGroup<T>[] = [];
  for (const item of items) {
    const date = dateOf(item);
    const key = dayKey(date);
    const last = groups.at(-1);
    if (last?.key === key) {
      last.items.push(item);
    } else {
      groups.push({ items: [item], key, label: dayLabel(date, now) });
    }
  }
  return groups;
};

/** "10:24 AM". */
export const clockTime = (date: Date) =>
  date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

/** Timer reading: "0:04", "12:48", "1:02:05"; unknown lengths read "0:00". */
export const formatClock = (seconds: number) => {
  const whole =
    Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const hours = Math.floor(whole / 3600);
  const minutes = Math.floor((whole % 3600) / 60);
  const rest = pad2(whole % 60);
  return hours > 0 ? `${hours}:${pad2(minutes)}:${rest}` : `${minutes}:${rest}`;
};

/** formatClock for lengths the backend gives in milliseconds. */
export const formatClockMs = (milliseconds: number) =>
  formatClock(milliseconds / MS_PER_SECOND);
