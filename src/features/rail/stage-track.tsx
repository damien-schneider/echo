import {
  centreOf,
  stageTrackGeometry,
} from "@/features/rail/stage-track-geometry";
import { useHasChanged } from "@/hooks/use-has-changed";
import { cn } from "@/lib/utils";

const TRACK_CENTRE_X = 18;

interface StageTrackProps {
  alert?: number;
  count: number;
  current: number;
}

/** Dotted progress track behind the Dictate rail: lit up to the current stage, dotted beyond. */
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
      <defs>
        <linearGradient id="stage-track-done" x1="0" x2="0" y1="0" y2="1">
          <stop className="[stop-color:var(--e-haze-3)]" offset="0" />
          <stop className="[stop-color:var(--e-lit)]" offset="1" />
        </linearGradient>
      </defs>
      <rect
        className="drop-shadow-[0_0_3px_var(--e-glow-3)] transition-[height] duration-(--e-dur-3) ease-(--e-ease-out)"
        fill="url(#stage-track-done)"
        height={doneLine ? doneLine.to - doneLine.from : 0}
        width={1.5}
        x={TRACK_CENTRE_X - 0.75}
        y={doneLine?.from ?? 0}
      />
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
      {Array.from({ length: count }, (_, index) => centreOf(index)).map((y) => {
        const kind = beadKind.get(y);
        return (
          <circle
            className={cn(
              "fill-e-lit transition-[r,opacity] duration-(--e-dur-3) ease-(--e-ease-out)",
              kind === "done" &&
                "opacity-70 drop-shadow-[0_0_2px_var(--e-glow-2)]",
              kind === "next" && "opacity-35",
              kind === undefined && "opacity-0"
            )}
            cx={TRACK_CENTRE_X}
            cy={y}
            key={y}
            r={kind === "done" ? 2.5 : 2}
          />
        );
      })}
    </svg>
  );
}
