import type { Meeting } from "@/lib/types";
import { dateOfUnixSeconds, groupByDay } from "@/lib/utils/time-format";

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
  dateOfUnixSeconds(meeting.start_time);

/** Newest first, grouped by local day: "Today", "Yesterday", "Monday"… */
export const groupMeetingsByDay = (meetings: readonly Meeting[], now: Date) =>
  groupByDay(
    [...meetings].sort((a, b) => b.start_time - a.start_time),
    meetingDate,
    now
  );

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
