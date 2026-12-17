import { stageTrackGeometry } from "@/features/rail/stage-track-geometry";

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
      {doneLine ? (
        <rect
          className="drop-shadow-[0_0_3px_var(--e-glow-3)]"
          fill="url(#stage-track-done)"
          height={doneLine.to - doneLine.from}
          width={1.5}
          x={TRACK_CENTRE_X - 0.75}
          y={doneLine.from}
        />
      ) : null}
      {dots.map((y) => (
        <circle
          className="fill-e-fill-3"
          cx={TRACK_CENTRE_X}
          cy={y}
          key={y}
          r={1}
        />
      ))}
      {beads.map((bead) =>
        bead.kind === "done" ? (
          <circle
            className="fill-e-lit opacity-70 drop-shadow-[0_0_2px_var(--e-glow-2)]"
            cx={TRACK_CENTRE_X}
            cy={bead.y}
            key={bead.y}
            r={2.5}
          />
        ) : (
          <circle
            className="fill-e-lit opacity-35"
            cx={TRACK_CENTRE_X}
            cy={bead.y}
            key={bead.y}
            r={2}
          />
        )
      )}
    </svg>
  );
}
