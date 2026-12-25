import { cn } from "@ctrl-ui/react/lib/cn";
import { useId } from "react";
import { timelineTicks } from "@/features/meetings/lib/meeting-format";
import type {
  SpeakerLane,
  SpeakerTurn,
} from "@/features/meetings/lib/speakers";
import { SeekSurface } from "@/features/playback/waveform/seek-surface";
import { useElementWidth } from "@/hooks/use-element-width";
import { formatClock } from "@/lib/utils/time-format";

const LANE_HEIGHT = 26;
const FIRST_LANE_Y = 16;
const TRACK_END_INSET = 4;
const MIN_TURN_PX = 4;
// Axis labels this close to the playhead give way to its own time.
const LABEL_CLEARANCE_PX = 34;
// Half the widest label ("10 min", "12:40"): a centred label never runs past the track.
const LABEL_HALF_WIDTH_PX = 19;

const LANE_TONES = [
  "fill-e-lit [filter:drop-shadow(0_0_4px_var(--e-glow-3))]",
  "fill-e-fg-2",
  "fill-e-fg-3",
] as const;

const laneTone = (index: number) => LANE_TONES[index] ?? "fill-e-fg-4";

interface Track {
  /** Px where the track ends. */
  end: number;
  /** Px per second along the track. */
  scale: number;
}

/** Where a turn sits on the track, in px; null when it starts after the audio ends (a partial recording). */
export const turnSpan = (turn: SpeakerTurn, track: Track) => {
  const x = (turn.startMs / 1000) * track.scale;
  if (x >= track.end) {
    return null;
  }
  const width = ((turn.endMs - turn.startMs) / 1000) * track.scale;
  return { width: Math.min(track.end - x, Math.max(MIN_TURN_PX, width)), x };
};

function Lanes({
  at,
  lanes,
  track,
}: {
  at: number;
  lanes: readonly SpeakerLane[];
  track: Track;
}) {
  return lanes.map((lane, index) => {
    const y = FIRST_LANE_Y + index * LANE_HEIGHT;
    return (
      <g key={lane.key}>
        <line
          className="stroke-e-fill-3"
          strokeDasharray="0 6"
          strokeLinecap="round"
          strokeWidth="1.8"
          x1={-1}
          x2={track.end}
          y1={y}
          y2={y}
        />
        {lane.turns.map((turn) => {
          const span = turnSpan(turn, track);
          return span ? (
            <rect
              className={cn(
                laneTone(index),
                "transition-opacity duration-(--e-dur-2) ease-(--e-ease-out)"
              )}
              height="7"
              key={turn.startMs}
              opacity={span.x > at ? 0.55 : 1}
              rx="3.5"
              width={span.width}
              x={span.x}
              y={y - 3.5}
            />
          ) : null;
        })}
      </g>
    );
  });
}

interface AxisProps {
  /** Px of the playhead. */
  at: number;
  axisY: number;
  /** Seconds. */
  duration: number;
  track: Track;
}

/** Minute marks that fit inside the track and clear the playhead, and where the playhead's time sits. */
export const axisLabels = ({
  at,
  duration,
  track,
}: Pick<AxisProps, "at" | "duration" | "track">) => {
  const right = track.end + TRACK_END_INSET;
  return {
    playheadX: Math.min(at, right - LABEL_HALF_WIDTH_PX),
    ticks: timelineTicks(duration * 1000)
      .map((minute) => ({ minute, x: minute * 60 * track.scale }))
      .filter(
        (tick) =>
          Math.abs(tick.x - at) > LABEL_CLEARANCE_PX &&
          tick.x + LABEL_HALF_WIDTH_PX <= right
      ),
  };
};

// Minute marks, then the playhead's own time, which the nearby marks make way for.
function AxisLabels({ at, axisY, duration, track }: AxisProps) {
  const labelY = axisY + 22;
  const { playheadX, ticks } = axisLabels({ at, duration, track });
  return (
    <>
      {ticks.map((tick) => (
        <text
          className="type-key fill-e-fg-3"
          key={tick.minute}
          textAnchor="middle"
          x={tick.x}
          y={labelY}
        >
          {tick.minute === 0 ? "0" : `${tick.minute} min`}
        </text>
      ))}
      <text
        className="type-key fill-e-fg-1 tabular-nums"
        textAnchor="middle"
        x={playheadX}
        y={labelY}
      >
        {formatClock(track.scale > 0 ? at / track.scale : 0)}
      </text>
    </>
  );
}

function Axis({ at, axisY, duration, track }: AxisProps) {
  const playedId = useId();
  return (
    <>
      <defs>
        <linearGradient id={playedId}>
          <stop className="[stop-color:var(--e-haze-3)]" offset="0" />
          <stop className="[stop-color:var(--e-lit)]" offset="1" />
        </linearGradient>
      </defs>
      <rect
        className="[filter:drop-shadow(0_0_4px_var(--e-glow-3))]"
        fill={`url(#${playedId})`}
        height="1.5"
        width={Math.max(0, at)}
        y={axisY - 0.75}
      />
      <line
        className="stroke-e-fill-3"
        strokeDasharray="0 7"
        strokeLinecap="round"
        strokeWidth="1.8"
        x1={at + 14}
        x2={Math.max(at + 14, track.end)}
        y1={axisY}
        y2={axisY}
      />
      <circle
        className="fill-e-lit [filter:drop-shadow(0_0_4px_var(--e-glow-3))_drop-shadow(0_0_9px_var(--e-glow-2))]"
        cx={at}
        cy={axisY}
        r="4.5"
      />
      <AxisLabels at={at} axisY={axisY} duration={duration} track={track} />
    </>
  );
}

const LaneNames = ({ lanes }: { lanes: readonly SpeakerLane[] }) => (
  <div className="flex w-26 shrink-0 flex-col pt-[3px]">
    {lanes.map((lane, index) => (
      <span
        className={cn(
          "type-row-desc flex h-6.5 items-center truncate pr-2",
          index === 0 ? "text-e-fg-1" : "text-e-fg-2"
        )}
        key={lane.key}
      >
        {lane.name}
      </span>
    ))}
  </div>
);

// Fades in from the top so it reads as a line through the lanes, not a bar.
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
        x={at - 0.75}
      />
    </>
  );
};

// Drawn where a press would put the playhead, not under the raw pointer.
const HoverLine = ({ at, height }: { at: number; height: number }) => (
  <rect className="fill-e-fg-3" height={height} width="1" x={at - 0.5} />
);

interface PlaybackTimelineProps {
  disabled: boolean;
  /** Seconds. */
  duration: number;
  lanes: readonly SpeakerLane[];
  onSeek: (seconds: number) => void;
  /** Seconds. */
  position: number;
}

export function PlaybackTimeline({
  disabled,
  duration,
  lanes,
  onSeek,
  position,
}: PlaybackTimelineProps) {
  const { measure, width } = useElementWidth<SVGSVGElement>();
  const length = Math.max(1, duration);
  const end = Math.max(0, width - TRACK_END_INSET);
  const track = { end, scale: end / length };
  const at = Math.min(end, Math.max(0, position) * track.scale);
  const axisY = FIRST_LANE_Y + lanes.length * LANE_HEIGHT + 4;
  return (
    <div className="flex">
      <LaneNames lanes={lanes} />
      <SeekSurface
        disabled={disabled}
        duration={length}
        onSeek={onSeek}
        position={position}
      >
        {(hoveredAt) => (
          <svg
            aria-hidden="true"
            className="block w-full overflow-visible"
            height={axisY + 30}
            ref={measure}
          >
            {width > 0 ? (
              <>
                <Lanes at={at} lanes={lanes} track={track} />
                {hoveredAt === null ? null : (
                  <HoverLine at={hoveredAt * end} height={axisY} />
                )}
                <Playhead at={at} height={axisY - 6} />
                <Axis at={at} axisY={axisY} duration={length} track={track} />
              </>
            ) : null}
          </svg>
        )}
      </SeekSurface>
    </div>
  );
}
