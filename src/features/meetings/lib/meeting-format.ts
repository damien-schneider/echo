import type { Meeting } from "@/lib/types";

const DAY_MS = 86_400_000;
const WEEKDAY_WINDOW_DAYS = 6;

const pad = (value: number) => String(value).padStart(2, "0");

/** Timer reading: "12:48", "1:02:05". */
export const formatClock = (ms: number) => {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(seconds)}`
    : `${minutes}:${pad(seconds)}`;
};

export const wholeMinutes = (ms: number) =>
  Math.max(1, Math.floor(ms / 60_000));

/** Meeting length in whole minutes, like a timer: "14 min", "1 h 12 min". */
export const formatLength = (ms: number | null | undefined) => {
  if (ms === null || ms === undefined) {
    return null;
  }
  const totalMinutes = wholeMinutes(ms);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) {
    return `${minutes} min`;
  }
  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
};

export const meetingDate = (meeting: Pick<Meeting, "start_time">) =>
  new Date(meeting.start_time * 1000);

export const formatTimeOfDay = (date: Date, locale?: string) =>
  date.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });

const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/** "Today", "Yesterday", a weekday within the week, else the date. */
export const dayLabel = (date: Date, now: Date, locale?: string) => {
  const daysAgo = Math.round((startOfDay(now) - startOfDay(date)) / DAY_MS);
  if (daysAgo === 0) {
    return "Today";
  }
  if (daysAgo === 1) {
    return "Yesterday";
  }
  if (daysAgo > 1 && daysAgo <= WEEKDAY_WINDOW_DAYS) {
    return date.toLocaleDateString(locale, { weekday: "long" });
  }
  return date.toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
};

export interface MeetingDayGroup {
  key: number;
  label: string;
  meetings: Meeting[];
}

interface GroupOptions {
  locale?: string;
  now: Date;
}

export const groupMeetingsByDay = (
  meetings: Meeting[],
  { locale, now }: GroupOptions
): MeetingDayGroup[] => {
  const sorted = [...meetings].sort((a, b) => b.start_time - a.start_time);
  const groups: MeetingDayGroup[] = [];
  for (const meeting of sorted) {
    const date = meetingDate(meeting);
    const key = startOfDay(date);
    const last = groups.at(-1);
    if (last?.key === key) {
      last.meetings.push(meeting);
    } else {
      groups.push({
        key,
        label: dayLabel(date, now, locale),
        meetings: [meeting],
      });
    }
  }
  return groups;
};

const TICK_STEPS_MIN = [1, 2, 5, 10, 15, 20, 30, 60, 120, 240] as const;
const MAX_TICKS = 5;

/** Axis marks in minutes for a timeline of this length: 0, 10, 20… */
export const timelineTicks = (lengthMs: number) => {
  const minutes = lengthMs / 60_000;
  const step =
    TICK_STEPS_MIN.find((candidate) => minutes / candidate < MAX_TICKS) ??
    TICK_STEPS_MIN.at(-1) ??
    1;
  const ticks: number[] = [];
  for (let tick = 0; tick <= minutes; tick += step) {
    ticks.push(tick);
  }
  return ticks;
};
