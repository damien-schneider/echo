import { cn } from "@ctrl-ui/react/lib/cn";
import { useId } from "react";
import { useElementWidth } from "@/hooks/use-element-width";

const laneStart = 104;
const elapsedMinutes = 12.8;
const axisY = 106;
const drawingHeight = 144;
// Narrower than this, the lanes have no room right of their labels.
const minimumWidth = 240;
// A tick label this close to "now" would touch it, so it fades out.
const tickClearance = 56;

interface Geometry {
  endX: number;
  nowX: number;
  scale: number;
  width: number;
}

function geometryFor(width: number, elapsed: number): Geometry {
  const endX = width - 52;
  const scale = (endX - laneStart) / elapsedMinutes;
  return { endX, nowX: laneStart + elapsed * scale, scale, width };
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

// Each clock tick moves the head a few pixels; gliding between ticks keeps it from stepping.
const followsClock = "duration-[40ms] ease-linear";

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
            ? "type-row-desc fill-e-fg-1"
            : "type-row-desc fill-e-fg-2"
        }
        dominantBaseline="middle"
        x={0}
        y={laneY(position)}
      >
        {lane.name}
      </text>
      {range(laneStart - 1, geometry.endX, 6).map((x) => (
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
  return turns.map(([lane, start, duration]) => {
    const heard = Math.min(Math.max(elapsed - start, 0), duration);
    return (
      <rect
        className={cn(
          "transition-[width,opacity]",
          followsClock,
          lane === 0
            ? "fill-e-lit drop-shadow-[0_0_4px_var(--e-glow-3)]"
            : "fill-e-fg-2",
          heard > 0 ? "opacity-100" : "opacity-0"
        )}
        height={7}
        key={`${lane}-${start}`}
        rx={3.5}
        width={heard * scale}
        x={laneStart + start * scale}
        y={laneY(lane) - 3.5}
      />
    );
  });
}

function Ticks({ geometry }: { geometry: Geometry }) {
  return ticks.map((minute) => {
    const x = laneStart + minute * geometry.scale;
    return (
      <text
        className={cn(
          "type-key fill-e-fg-3 transition-opacity",
          Math.abs(x - geometry.nowX) < tickClearance && "opacity-0"
        )}
        key={minute}
        textAnchor="middle"
        x={x}
        y={132}
      >
        {minute === 0 ? "0" : `${minute} min`}
      </text>
    );
  });
}

interface AxisProps {
  elapsedGradient: string;
  geometry: Geometry;
  nowGradient: string;
}

function Axis({ elapsedGradient, geometry, nowGradient }: AxisProps) {
  const { nowX, width } = geometry;
  return (
    <>
      <rect
        className={cn("transition-[x]", followsClock)}
        fill={`url(#${nowGradient})`}
        height={94}
        width={1.5}
        x={nowX - 0.75}
      />
      <rect
        className={cn(
          "drop-shadow-[0_0_4px_var(--e-glow-3)] transition-[width]",
          followsClock
        )}
        fill={`url(#${elapsedGradient})`}
        height={1.5}
        width={Math.max(0, nowX - 16 - laneStart)}
        x={laneStart}
        y={axisY - 0.75}
      />
      {range(nowX + 24, width - 1, 7).map((x) => (
        <circle className="fill-e-fill-3" cx={x} cy={axisY} key={x} r={0.9} />
      ))}
      <circle
        className={cn(
          "fill-e-lit drop-shadow-[0_0_6px_var(--e-glow-3)] transition-[cx]",
          followsClock
        )}
        cx={nowX}
        cy={axisY}
        r={4.5}
      />
      <Ticks geometry={geometry} />
      <text
        className={cn("type-key fill-e-fg-1 transition-[x]", followsClock)}
        textAnchor="middle"
        x={nowX}
        y={132}
      >
        now
      </text>
    </>
  );
}

function LanesDrawing({ elapsed, width }: { elapsed: number; width: number }) {
  const nowGradient = useId();
  const elapsedGradient = useId();
  const geometry = geometryFor(width, elapsed);
  return (
    <>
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
    </>
  );
}

export const meetingMinutes = elapsedMinutes;

// Drawn at the measured width, so labels keep their type size on every screen.
export function SpeakerLanes({ elapsed }: { elapsed: number }) {
  const { ref, width } = useElementWidth<SVGSVGElement>();
  const drawnWidth = width !== null && width >= minimumWidth ? width : null;
  return (
    <svg
      aria-hidden="true"
      className="block h-[144px] w-full overflow-visible"
      ref={ref}
      viewBox={
        drawnWidth === null ? undefined : `0 0 ${drawnWidth} ${drawingHeight}`
      }
    >
      {drawnWidth === null ? null : (
        <LanesDrawing elapsed={elapsed} width={drawnWidth} />
      )}
    </svg>
  );
}
