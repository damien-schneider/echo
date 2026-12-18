import { cn } from "@ctrl-ui/react/lib/cn";
import { formatMegabytes } from "@/data/models";

export type DotTone = "lit" | "muted";

export interface DotSegment {
  label?: string;
  megabytes: number;
  tone: DotTone;
}

const megabytesPerDot = 100;
const pitch = 13;
const segmentPitch = 17;

function dotCount(megabytes: number) {
  return Math.max(1, Math.round(megabytes / megabytesPerDot));
}

const toneClasses: Record<DotTone, string> = {
  lit: "fill-e-lit drop-shadow-[0_0_3px_var(--e-glow-3)]",
  // A muted gauge lights while its row is hovered, so sizes compare against the default.
  muted:
    "fill-e-fg-3 transition-[fill] duration-(--e-dur-2) group-hover/model:fill-e-lit",
};

interface SizeGaugeProps {
  className?: string;
  segment: DotSegment;
  slots: number;
}

// One dot per 100 MB; empty dots fill the scale so rows compare.
export function SizeGauge({ className, segment, slots }: SizeGaugeProps) {
  const filled = dotCount(segment.megabytes);
  return (
    <svg
      aria-hidden="true"
      className={cn("h-auto w-full overflow-visible", className)}
      viewBox={`0 0 ${slots * pitch} ${pitch}`}
    >
      {Array.from({ length: slots }, (_, slot) => {
        const cx = slot * pitch + pitch / 2;
        return slot < filled ? (
          <circle
            className={toneClasses[segment.tone]}
            cx={cx}
            cy={pitch / 2}
            key={cx}
            r={3}
          />
        ) : (
          <circle
            className="fill-e-fill-3"
            cx={cx}
            cy={pitch / 2}
            key={cx}
            r={1.2}
          />
        );
      })}
    </svg>
  );
}

interface PlacedDot {
  cx: number;
  tone: DotTone;
}

function placeSegments(segments: readonly DotSegment[]) {
  const dots: PlacedDot[] = [];
  const starts: number[] = [];
  let slot = 0;
  for (const segment of segments) {
    starts.push(slot);
    for (let index = 0; index < dotCount(segment.megabytes); index += 1) {
      dots.push({
        cx: slot * segmentPitch + segmentPitch / 2,
        tone: segment.tone,
      });
      slot += 1;
    }
    slot += 1;
  }
  return { dots, starts, width: (slot - 1) * segmentPitch };
}

// Segments sit one empty slot apart with their labels under each start.
export function SegmentedDots({
  segments,
}: {
  segments: readonly DotSegment[];
}) {
  const { dots, starts, width } = placeSegments(segments);
  return (
    <svg
      aria-hidden="true"
      className="h-auto w-full overflow-visible"
      viewBox={`0 0 ${width} 64`}
    >
      {dots.map((dot) => (
        <circle
          className={toneClasses[dot.tone]}
          cx={dot.cx}
          cy={8}
          key={dot.cx}
          r={3.5}
        />
      ))}
      {segments.map((segment, position) => (
        <text
          className="hidden lg:block"
          key={segment.label}
          x={(starts[position] ?? 0) * segmentPitch + 2}
          y={38}
        >
          <tspan className="fill-e-fg-2 font-sans text-[13px]">
            {segment.label}
          </tspan>
          <tspan
            className="fill-e-fg-1 font-medium font-mono text-[12px]"
            dy={20}
            x={(starts[position] ?? 0) * segmentPitch + 2}
          >
            {formatMegabytes(segment.megabytes)}
          </tspan>
        </text>
      ))}
    </svg>
  );
}
