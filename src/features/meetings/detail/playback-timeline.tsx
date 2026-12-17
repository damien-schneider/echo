import { type KeyboardEvent, type MouseEvent, useId } from "react";
import { timelineTicks } from "@/features/meetings/lib/meeting-format";
import type { SpeakerLane } from "@/features/meetings/lib/speakers";
import { cn } from "@/lib/utils";
import { formatClock } from "@/lib/utils/time-format";

const LANE_HEIGHT = 26;
const FIRST_LANE_Y = 16;
const KEY_STEP_MS = 5000;
// Axis labels closer than this to the playhead give way to its own time.
const LABEL_CLEARANCE = 0.07;

const LANE_TONES = [
  "fill-e-lit [filter:drop-shadow(0_0_4px_var(--e-glow-3))]",
  "fill-e-fg-2",
  "fill-e-fg-3",
] as const;

const laneTone = (index: number) => LANE_TONES[index] ?? "fill-e-fg-4";

const pct = (fraction: number) =>
  `${Math.min(100, Math.max(0, fraction * 100))}%`;

interface PlaybackTimelineProps {
  durationMs: number;
  lanes: readonly SpeakerLane[];
  onSeek: (ms: number) => void;
  positionMs: number;
}

const Axis = ({
  axisY,
  durationMs,
  at,
  positionMs,
}: {
  at: number;
  axisY: number;
  durationMs: number;
  positionMs: number;
}) => {
  const gradientId = useId();
  const labelY = axisY + 24;
  const ticks = timelineTicks(durationMs).filter(
    (minute) => Math.abs((minute * 60_000) / durationMs - at) > LABEL_CLEARANCE
  );
  return (
    <>
      <defs>
        <linearGradient id={gradientId}>
          <stop className="[stop-color:var(--e-haze-3)]" offset="0" />
          <stop className="[stop-color:var(--e-lit)]" offset="1" />
        </linearGradient>
      </defs>
      <rect
        className="[filter:drop-shadow(0_0_4px_var(--e-glow-3))]"
        fill={`url(#${gradientId})`}
        height="1.5"
        width={pct(at)}
        y={axisY - 0.75}
      />
      <svg
        aria-hidden="true"
        overflow="visible"
        width={pct(1 - at)}
        x={pct(at)}
      >
        <line
          className="stroke-e-fill-3"
          strokeDasharray="0 7"
          strokeLinecap="round"
          strokeWidth="1.8"
          x1="14"
          x2="100%"
          y1={axisY}
          y2={axisY}
        />
      </svg>
      <circle
        className="fill-e-lit [filter:drop-shadow(0_0_6px_var(--e-glow-2))]"
        cx={pct(at)}
        cy={axisY}
        r="4.5"
      />
      {ticks.map((minute) => (
        <text
          className="fill-e-fg-3 font-mono text-[10px]"
          key={minute}
          textAnchor="middle"
          x={pct((minute * 60_000) / durationMs)}
          y={labelY}
        >
          {minute === 0 ? "0" : `${minute} min`}
        </text>
      ))}
      <text
        className="fill-e-fg-1 font-mono text-[10px]"
        textAnchor="middle"
        x={pct(at)}
        y={labelY}
      >
        {formatClock(positionMs / 1000)}
      </text>
    </>
  );
};

/** One lane per voice with its turns, the playhead and a minute axis (design: playback.js). */
export const PlaybackTimeline = ({
  durationMs,
  lanes,
  onSeek,
  positionMs,
}: PlaybackTimelineProps) => {
  const playheadId = useId();
  const length = Math.max(1, durationMs);
  const at = Math.min(1, positionMs / length);
  const axisY = FIRST_LANE_Y + lanes.length * LANE_HEIGHT + 4;
  const seekToPointer = (event: MouseEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    onSeek(((event.clientX - box.left) / box.width) * length);
  };
  const seekWithKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = {
      ArrowLeft: positionMs - KEY_STEP_MS,
      ArrowRight: positionMs + KEY_STEP_MS,
      End: length,
      Home: 0,
    };
    const target = moves[event.key];
    if (target !== undefined) {
      event.preventDefault();
      onSeek(Math.min(length, Math.max(0, target)));
    }
  };
  return (
    <div className="flex">
      <div className="flex w-26 shrink-0 flex-col pt-[3px]">
        {lanes.map((lane, index) => (
          <span
            className={cn(
              "flex h-6.5 items-center truncate pr-2 text-[11.5px]",
              index === 0 ? "text-e-fg-1" : "text-e-fg-2"
            )}
            key={lane.key}
          >
            {lane.name}
          </span>
        ))}
      </div>
      <div
        aria-label="Playback position"
        aria-valuemax={Math.round(length / 1000)}
        aria-valuemin={0}
        aria-valuenow={Math.round(positionMs / 1000)}
        aria-valuetext={`${formatClock(positionMs / 1000)} of ${formatClock(length / 1000)}`}
        className="min-w-0 flex-1 cursor-pointer rounded-sm outline-none focus-visible:bg-e-fill-1"
        onClick={seekToPointer}
        onKeyDown={seekWithKeys}
        role="slider"
        tabIndex={0}
      >
        <svg
          aria-hidden="true"
          className="w-full overflow-visible"
          height={axisY + 30}
        >
          <defs>
            <linearGradient id={playheadId} x1="0" x2="0" y1="0" y2="1">
              <stop className="[stop-color:var(--e-haze-0)]" offset="0" />
              <stop className="[stop-color:var(--e-haze-3)]" offset="1" />
            </linearGradient>
          </defs>
          {lanes.map((lane, index) => {
            const y = FIRST_LANE_Y + index * LANE_HEIGHT;
            return (
              <g key={lane.key}>
                <line
                  className="stroke-e-fill-3"
                  strokeDasharray="0 6"
                  strokeLinecap="round"
                  strokeWidth="1.8"
                  x1="1"
                  x2="100%"
                  y1={y}
                  y2={y}
                />
                {lane.turns.map((turn) => (
                  <rect
                    className={laneTone(index)}
                    height="7"
                    key={turn.startMs}
                    opacity={turn.startMs > positionMs ? 0.55 : 1}
                    rx="3.5"
                    width={pct(
                      Math.max(0.004, (turn.endMs - turn.startMs) / length)
                    )}
                    x={pct(turn.startMs / length)}
                    y={y - 3.5}
                  />
                ))}
              </g>
            );
          })}
          <rect
            fill={`url(#${playheadId})`}
            height={axisY - 6}
            width="1.5"
            x={pct(at)}
          />
          <Axis
            at={at}
            axisY={axisY}
            durationMs={length}
            positionMs={positionMs}
          />
        </svg>
      </div>
    </div>
  );
};
