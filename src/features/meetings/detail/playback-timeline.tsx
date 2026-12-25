import { useId } from "react";
import { timelineTicks } from "@/features/meetings/lib/meeting-format";
import type { SpeakerLane } from "@/features/meetings/lib/speakers";
import { SeekSlider } from "@/features/playback/seek-slider";
import { cn } from "@/lib/utils";
import { formatClock } from "@/lib/utils/time-format";

const LANE_HEIGHT = 26;
const FIRST_LANE_Y = 16;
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

const LaneNames = ({ lanes }: { lanes: readonly SpeakerLane[] }) => (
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
);

const LaneTurns = ({
  durationMs,
  index,
  lane,
  positionMs,
}: {
  durationMs: number;
  index: number;
  lane: SpeakerLane;
  positionMs: number;
}) => {
  const y = FIRST_LANE_Y + index * LANE_HEIGHT;
  return (
    <g>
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
          width={pct(Math.max(0.004, (turn.endMs - turn.startMs) / durationMs))}
          x={pct(turn.startMs / durationMs)}
          y={y - 3.5}
        />
      ))}
    </g>
  );
};

const Playhead = ({ at, height }: { at: number; height: number }) => {
  const gradientId = useId();
  return (
    <>
      <defs>
        <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
          <stop className="[stop-color:var(--e-haze-0)]" offset="0" />
          <stop className="[stop-color:var(--e-haze-3)]" offset="1" />
        </linearGradient>
      </defs>
      <rect
        fill={`url(#${gradientId})`}
        height={height}
        width="1.5"
        x={pct(at)}
      />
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
  const length = Math.max(1, durationMs);
  const at = Math.min(1, positionMs / length);
  const axisY = FIRST_LANE_Y + lanes.length * LANE_HEIGHT + 4;
  return (
    <div className="flex">
      <LaneNames lanes={lanes} />
      <SeekSlider
        length={length / 1000}
        onSeek={(seconds) => onSeek(seconds * 1000)}
        position={positionMs / 1000}
      >
        {(hoveredAt) => (
          <svg
            aria-hidden="true"
            className="w-full overflow-visible"
            height={axisY + 30}
          >
            {lanes.map((lane, index) => (
              <LaneTurns
                durationMs={length}
                index={index}
                key={lane.key}
                lane={lane}
                positionMs={positionMs}
              />
            ))}
            {hoveredAt === null ? null : (
              <rect
                className="fill-e-fg-3"
                height={axisY}
                width="1"
                x={pct(hoveredAt)}
              />
            )}
            <Playhead at={at} height={axisY - 6} />
            <Axis
              at={at}
              axisY={axisY}
              durationMs={length}
              positionMs={positionMs}
            />
          </svg>
        )}
      </SeekSlider>
    </div>
  );
};
