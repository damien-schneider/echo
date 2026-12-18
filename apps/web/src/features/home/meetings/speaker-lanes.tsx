import { cn } from "@ctrl-ui/react/lib/cn";
import { useId } from "react";

const laneStart = 104;
const elapsedMinutes = 12.8;
const axisY = 106;

// Phones get a narrower drawing so the lane labels stay readable instead of shrinking with the SVG.
const desktopWidth = 992;
const phoneWidth = 320;

interface Geometry {
  nowX: number;
  scale: number;
  width: number;
}

function geometryFor(width: number): Geometry {
  const nowX = width - 52;
  return { nowX, scale: (nowX - laneStart) / elapsedMinutes, width };
}

const lanes = [
  { name: "Your mic", tone: "lit" },
  { name: "The call", tone: "muted" },
] as const;

// [lane, start minute, duration in minutes]
const turns = [
  [0, 0.19, 0.89],
  [0, 2.9, 0.71],
  [0, 4.99, 1.41],
  [0, 8.81, 0.71],
  [0, 11.91, 0.89],
  [1, 1.19, 1.6],
  [1, 3.69, 1.19],
  [1, 6.51, 1.0],
  [1, 7.59, 1.11],
  [1, 9.6, 0.41],
  [1, 10.09, 1.71],
] as const;

const ticks = [0, 5, 10] as const;

const laneY = (lane: number) => 16 + lane * 26;

function range(from: number, to: number, step: number) {
  const values: number[] = [];
  for (let value = from; value < to; value += step) {
    values.push(value);
  }
  return values;
}

function Lanes({ geometry }: { geometry: Geometry }) {
  return lanes.map((lane, position) => (
    <g key={lane.name}>
      <text
        className={
          position === 0
            ? "fill-e-fg-1 font-sans text-[11.5px]"
            : "fill-e-fg-2 font-sans text-[11.5px]"
        }
        dominantBaseline="middle"
        x={0}
        y={laneY(position)}
      >
        {lane.name}
      </text>
      {range(laneStart - 1, geometry.nowX, 6).map((x) => (
        <circle
          className="fill-e-fill-3"
          cx={x}
          cy={laneY(position)}
          key={x}
          r={0.9}
        />
      ))}
    </g>
  ));
}

function Turns({ elapsed, geometry }: { elapsed: number; geometry: Geometry }) {
  const { scale } = geometry;
  return turns.map(([lane, start, duration]) => (
    <rect
      className={cn(
        "origin-left transition-[opacity,scale] duration-(--e-dur-3) [transform-box:fill-box]",
        lane === 0
          ? "fill-e-lit drop-shadow-[0_0_4px_var(--e-glow-3)]"
          : "fill-e-fg-2",
        start < elapsed ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0"
      )}
      height={7}
      key={`${lane}-${start}`}
      rx={3.5}
      width={duration * scale}
      x={laneStart + start * scale}
      y={laneY(lane) - 3.5}
    />
  ));
}

interface AxisProps {
  elapsedGradient: string;
  geometry: Geometry;
  nowGradient: string;
}

function Axis({ elapsedGradient, geometry, nowGradient }: AxisProps) {
  const { nowX, scale, width } = geometry;
  return (
    <>
      <rect
        fill={`url(#${nowGradient})`}
        height={94}
        width={1.5}
        x={nowX - 0.75}
      />
      <rect
        className="drop-shadow-[0_0_4px_var(--e-glow-3)]"
        fill={`url(#${elapsedGradient})`}
        height={1.5}
        width={nowX - 16 - laneStart}
        x={laneStart}
        y={axisY - 0.75}
      />
      {range(nowX + 24, width - 1, 7).map((x) => (
        <circle className="fill-e-fill-3" cx={x} cy={axisY} key={x} r={0.9} />
      ))}
      <circle
        className="fill-e-lit drop-shadow-[0_0_6px_var(--e-glow-3)]"
        cx={nowX}
        cy={axisY}
        r={4.5}
      />
      {ticks.map((minute) => (
        <text
          className="fill-e-fg-3 font-mono text-[10px]"
          key={minute}
          textAnchor="middle"
          x={laneStart + minute * scale}
          y={132}
        >
          {minute === 0 ? "0" : `${minute} min`}
        </text>
      ))}
      <text
        className="fill-e-fg-1 font-mono text-[10px]"
        textAnchor="middle"
        x={nowX}
        y={132}
      >
        now
      </text>
    </>
  );
}

function LanesDrawing({
  className,
  elapsed,
  width,
}: {
  className: string;
  elapsed: number;
  width: number;
}) {
  const nowGradient = useId();
  const elapsedGradient = useId();
  const geometry = geometryFor(width);
  return (
    <svg aria-hidden="true" className={className} viewBox={`0 0 ${width} 144`}>
      <defs>
        <linearGradient id={nowGradient} x1="0" x2="0" y1="0" y2="1">
          <stop className="[stop-color:var(--e-haze-0)]" offset="0" />
          <stop className="[stop-color:var(--e-haze-3)]" offset="1" />
        </linearGradient>
        <linearGradient id={elapsedGradient}>
          <stop className="[stop-color:var(--e-haze-3)]" offset="0" />
          <stop className="[stop-color:var(--e-lit)]" offset="1" />
        </linearGradient>
      </defs>
      <Lanes geometry={geometry} />
      <Turns elapsed={elapsed} geometry={geometry} />
      <Axis
        elapsedGradient={elapsedGradient}
        geometry={geometry}
        nowGradient={nowGradient}
      />
    </svg>
  );
}

export const meetingMinutes = elapsedMinutes;

// Your microphone and the call are recorded as two lanes; turns fill in as minutes pass.
export function SpeakerLanes({ elapsed }: { elapsed: number }) {
  return (
    <>
      <LanesDrawing
        className="h-auto w-full sm:hidden"
        elapsed={elapsed}
        width={phoneWidth}
      />
      <LanesDrawing
        className="hidden h-auto w-full sm:block"
        elapsed={elapsed}
        width={desktopWidth}
      />
    </>
  );
}
