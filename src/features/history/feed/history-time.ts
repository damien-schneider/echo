const MS_PER_SECOND = 1000;
const WEEK_DAYS = 7;

export const dateOfSeconds = (seconds: number) =>
  new Date(seconds * MS_PER_SECOND);

const pad2 = (value: number) => String(value).padStart(2, "0");

/** Local calendar day, e.g. "2026-12-17". */
export const dayKey = (date: Date) =>
  `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

const daysBefore = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() - days);

const daysBetween = (earlier: Date, later: Date) =>
  Math.round(
    (startOfDay(later).getTime() - startOfDay(earlier).getTime()) / 86_400_000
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

/** "10:24 AM". */
export const clockTime = (date: Date) =>
  date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

/** "0:04", "12:30"; unknown lengths read "0:00". */
export const playbackTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "0:00";
  }
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${pad2(whole % 60)}`;
};
