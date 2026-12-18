import { cn } from "@ctrl-ui/react/lib/cn";
import { useId } from "react";
import {
  centreOf,
  stageTrackGeometry,
} from "@/features/rail/stage-track-geometry";
import { useHasChanged } from "@/hooks/use-has-changed";

const TRACK_CENTRE_X = 18;

interface StageTrackProps {
  alert?: number;
  count: number;
  current: number;
}

type Geometry = ReturnType<typeof stageTrackGeometry>;

const DoneLine = ({ line }: { line: Geometry["doneLine"] }) => {
  const gradientId = useId();
  return (
    <>
      <defs>
        <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
          <stop className="[stop-color:var(--e-haze-3)]" offset="0" />
          <stop className="[stop-color:var(--e-lit)]" offset="1" />
        </linearGradient>
      </defs>
      <rect
        className="drop-shadow-[0_0_3px_var(--e-glow-3)] transition-[height] duration-(--e-dur-3) ease-(--e-ease-out)"
        fill={`url(#${gradientId})`}
        height={line ? line.to - line.from : 0}
        width={1.5}
        x={TRACK_CENTRE_X - 0.75}
        y={line?.from ?? 0}
      />
    </>
  );
};

interface BeadProps {
  kind: Geometry["beads"][number]["kind"] | undefined;
  y: number;
}

const Bead = ({ kind, y }: BeadProps) => (
  <circle
    className={cn(
      "fill-e-lit transition-[r,opacity] duration-(--e-dur-3) ease-(--e-ease-out)",
      kind === "done" && "opacity-70 drop-shadow-[0_0_2px_var(--e-glow-2)]",
      kind === "next" && "opacity-35",
      kind === undefined && "opacity-0"
    )}
    cx={TRACK_CENTRE_X}
    cy={y}
    r={kind === "done" ? 2.5 : 2}
  />
);

export function StageTrack({ count, current, alert }: StageTrackProps) {
  const { beads, dots, doneLine } = stageTrackGeometry({
    alert,
    count,
    current,
  });
  const beadKind = new Map(beads.map((bead) => [bead.y, bead.kind]));
  const moved = useHasChanged(current);
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-0 overflow-visible"
      height={count * 34}
      width={36}
    >
      <DoneLine line={doneLine} />
      {dots.map((y) => (
        <circle
          className={cn("fill-e-fill-3", moved && "e-fade-in")}
          cx={TRACK_CENTRE_X}
          cy={y}
          key={y}
          r={1}
        />
      ))}
      {/* one circle per stage, so a bead turning done or next eases instead of popping */}
      {Array.from({ length: count }, (_, index) => centreOf(index)).map((y) => (
        <Bead key={y} kind={beadKind.get(y)} y={y} />
      ))}
    </svg>
  );
}
