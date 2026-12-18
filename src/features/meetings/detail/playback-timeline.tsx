import { useId } from "react";
import { timelineTicks } from "@/features/meetings/lib/meeting-format";
import type {
  SpeakerLane,
  SpeakerTurn,
} from "@/features/meetings/lib/speakers";
import { SeekSurface } from "@/features/playback/waveform/seek-surface";
import { useElementWidth } from "@/features/playback/waveform/use-element-width";
import { cn } from "@/lib/utils";
import { formatClock } from "@/lib/utils/time-format";

const LANE_HEIGHT = 26;
const FIRST_LANE_Y = 16;
const TRACK_END_INSET = 4;
const MIN_TURN_PX = 4;
// Axis labels this close to the playhead give way to its own time.
const LABEL_CLEARANCE_PX = 34;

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

const Lanes = ({
  at,
  lanes,
  track,
}: {
  at: number;
  lanes: readonly SpeakerLane[];
  track: Track;
}) =>
  lanes.map((lane, index) => {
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

interface AxisProps {
  /** Px of the playhead. */
  at: number;
  axisY: number;
  /** Seconds. */
  duration: number;
  track: Track;
}

/** Glowing played line, dotted rest, the playhead dot and minute labels (design: playback.js). */
const Axis = ({ at, axisY, duration, track }: AxisProps) => {
  const playedId = useId();
  const labelY = axisY + 22;
  const ticks = timelineTicks(duration * 1000)
    .map((minute) => ({ minute, x: minute * 60 * track.scale }))
    .filter((tick) => Math.abs(tick.x - at) > LABEL_CLEARANCE_PX);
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
      {ticks.map((tick) => (
        <text
          className="fill-e-fg-3 font-mono text-[10px]"
          key={tick.minute}
          textAnchor="middle"
          x={tick.x}
          y={labelY}
        >
          {tick.minute === 0 ? "0" : `${tick.minute} min`}
        </text>
      ))}
      <text
        className="fill-e-fg-1 font-mono text-[10px] tabular-nums"
        textAnchor="middle"
        x={at}
        y={labelY}
      >
        {formatClock(track.scale > 0 ? at / track.scale : 0)}
      </text>
    </>
  );
};

interface PlaybackTimelineProps {
  disabled: boolean;
  /** Seconds. */
  duration: number;
  lanes: readonly SpeakerLane[];
  onSeek: (seconds: number) => void;
  /** Seconds. */
  position: number;
}

/** One lane per voice with its turns, the playhead and a minute axis; click, drag or keys to seek. */
export const PlaybackTimeline = ({
  disabled,
  duration,
  lanes,
  onSeek,
  position,
}: PlaybackTimelineProps) => {
  const playheadId = useId();
  const { measure, width } = useElementWidth<SVGSVGElement>();
  const length = Math.max(1, duration);
  const end = Math.max(0, width - TRACK_END_INSET);
  const track = { end, scale: end / length };
  const at = Math.min(end, Math.max(0, position) * track.scale);
  const axisY = FIRST_LANE_Y + lanes.length * LANE_HEIGHT + 4;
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
      <SeekSurface
        className="min-w-0 flex-1"
        disabled={disabled}
        duration={length}
        onSeek={onSeek}
        position={position}
      >
        <svg
          aria-hidden="true"
          className="block w-full overflow-visible"
          height={axisY + 30}
          ref={measure}
        >
          <defs>
            <linearGradient id={playheadId} x1="0" x2="0" y1="0" y2="1">
              <stop className="[stop-color:var(--e-haze-0)]" offset="0" />
              <stop className="[stop-color:var(--e-haze-3)]" offset="1" />
            </linearGradient>
          </defs>
          {width > 0 ? (
            <>
              <Lanes at={at} lanes={lanes} track={track} />
              <rect
                fill={`url(#${playheadId})`}
                height={axisY - 6}
                width="1.5"
                x={at - 0.75}
              />
              <Axis at={at} axisY={axisY} duration={length} track={track} />
            </>
          ) : null}
        </svg>
      </SeekSurface>
    </div>
  );
};
