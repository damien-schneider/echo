import { useId } from "react";

const width = 992;
const laneStart = 104;
const nowX = width - 52;
const elapsedMinutes = 12.8;
const scale = (nowX - laneStart) / elapsedMinutes;
const axisY = 106;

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

function Lanes() {
  return lanes.map((lane, position) => (
    <g key={lane.name}>
      <text
        className={
          position === 0
            ? "fill-fg-1 font-grotesk text-[11.5px]"
            : "fill-fg-2 font-grotesk text-[11.5px]"
        }
        dominantBaseline="middle"
        x={0}
        y={laneY(position)}
      >
        {lane.name}
      </text>
      {range(laneStart - 1, nowX, 6).map((x) => (
        <circle
          className="fill-fill-3"
          cx={x}
          cy={laneY(position)}
          key={x}
          r={0.9}
        />
      ))}
    </g>
  ));
}

function Turns() {
  return turns.map(([lane, start, duration]) => (
    <rect
      className={
        lane === 0
          ? "fill-lit drop-shadow-[0_0_4px_var(--e-glow-3)]"
          : "fill-fg-2"
      }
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
  nowGradient: string;
}

function Axis({ nowGradient, elapsedGradient }: AxisProps) {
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
        <circle className="fill-fill-3" cx={x} cy={axisY} key={x} r={0.9} />
      ))}
      <circle
        className="fill-lit drop-shadow-[0_0_6px_var(--e-glow-3)]"
        cx={nowX}
        cy={axisY}
        r={4.5}
      />
      {ticks.map((minute) => (
        <text
          className="fill-fg-3 font-mono text-[10px]"
          key={minute}
          textAnchor="middle"
          x={laneStart + minute * scale}
          y={132}
        >
          {minute === 0 ? "0" : `${minute} min`}
        </text>
      ))}
      <text
        className="fill-fg-1 font-mono text-[10px]"
        textAnchor="middle"
        x={nowX}
        y={132}
      >
        now
      </text>
    </>
  );
}

// Your microphone and the call are recorded as two lanes, so voices stay apart.
export function SpeakerLanes() {
  const nowGradient = useId();
  const elapsedGradient = useId();
  return (
    <svg
      aria-hidden="true"
      className="h-auto w-full"
      viewBox={`0 0 ${width} 144`}
    >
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
      <Lanes />
      <Turns />
      <Axis elapsedGradient={elapsedGradient} nowGradient={nowGradient} />
    </svg>
  );
}
