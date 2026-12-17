import type { WeekDay } from "@/features/history/feed/history-time";
import { cn } from "@/lib/utils";

const BEAD_SIZES = [
  "size-1",
  "size-1.5",
  "size-2",
  "size-2.5",
  "size-3",
  "size-[13px]",
] as const;
const BEAD_OPACITIES = [
  "opacity-30",
  "opacity-55",
  "opacity-65",
  "opacity-75",
  "opacity-85",
  "opacity-95",
] as const;

/** 0 for an empty day, up to 5 for the busiest day of the week. */
const beadStep = (count: number, busiest: number) =>
  count === 0 || busiest === 0
    ? 0
    : Math.max(1, Math.round((count / busiest) * (BEAD_SIZES.length - 1)));

export const dayGroupId = (key: string) => `history-day-${key}`;

const jumpTo = (key: string) =>
  document
    .getElementById(dayGroupId(key))
    ?.scrollIntoView({ behavior: "smooth", block: "start" });

const entriesLabel = (count: number) =>
  count === 1 ? "1 entry" : `${count} entries`;

/** Last seven days on a dotted track; bead size follows how much was kept that day. */
export function WeekStrip({ days }: { days: readonly WeekDay[] }) {
  const busiest = Math.max(...days.map((day) => day.count));
  return (
    <nav aria-label="This week" className="relative h-[104px] px-[18px]">
      <span
        aria-hidden="true"
        className="absolute top-[41px] right-[78px] left-[58px] h-[2.4px] bg-[length:7px_2.4px] bg-[radial-gradient(circle,var(--e-lit)_1.2px,transparent_1.3px)] opacity-25"
      />
      <ol className="relative flex h-full justify-between">
        {days.map((day) => {
          const step = beadStep(day.count, busiest);
          return (
            <li className="w-20" key={day.key}>
              <button
                aria-label={`${day.longLabel}, ${entriesLabel(day.count)}`}
                className="flex w-full cursor-pointer flex-col items-center pt-2.5 outline-none focus-visible:rounded-xl focus-visible:ring-2 focus-visible:ring-e-edge-strong disabled:cursor-default"
                disabled={day.count === 0}
                onClick={() => jumpTo(day.key)}
                type="button"
              >
                <span
                  className={cn(
                    "h-3.5 text-[11px] leading-[14px]",
                    day.isToday
                      ? "font-semibold text-e-fg-1"
                      : "font-medium text-e-fg-3"
                  )}
                >
                  {day.label}
                </span>
                <span className="flex h-9 items-center justify-center">
                  {day.isToday ? (
                    <span className="size-2.5 rounded-full bg-e-lit shadow-[0_0_8px_var(--e-glow-3),0_0_18px_var(--e-glow-2)]" />
                  ) : (
                    <span
                      className={cn(
                        "rounded-full bg-e-lit shadow-[0_0_8px_var(--e-glow-3)]",
                        BEAD_SIZES[step],
                        BEAD_OPACITIES[step]
                      )}
                    />
                  )}
                </span>
                <span
                  className={cn(
                    "mt-1 font-dot font-extrabold text-[22px] leading-none",
                    day.isToday ? "text-e-fg-1" : "text-e-fg-2"
                  )}
                >
                  {day.date}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
