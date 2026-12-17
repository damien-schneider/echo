import { useElementWidth } from "@/features/general/controls/use-element-width";
import { storageBarSegments } from "@/features/general/storage/storage-bar-geometry";
import type {
  StorageEntry,
  StorageTone,
} from "@/features/general/storage/storage-entries";
import { cn } from "@/lib/utils";

const BAR_HEIGHT = 12;
const SEGMENT_GAP = 3;

export const TONE_FILLS = {
  "chart-2": "fill-e-chart-2",
  "chart-3": "fill-e-chart-3",
  "chart-4": "fill-e-chart-4",
  "chart-5": "fill-e-chart-5",
  "fg-1": "fill-e-fg-1 drop-shadow-[0_0_6px_var(--e-glow-2)]",
} as const satisfies Record<StorageTone, string>;

/** One segment per model on disk; unfinished downloads show their missing part hollow. */
export function StorageBar({ entries }: { entries: StorageEntry[] }) {
  const [ref, width] = useElementWidth<HTMLDivElement>();
  const segments = storageBarSegments({ entries, gap: SEGMENT_GAP, width });
  return (
    <div aria-hidden="true" className="h-3 w-full" ref={ref}>
      <svg className="block h-3 w-full overflow-visible">
        <title>Disk space by model</title>
        {segments.map((segment) =>
          segment.pending ? (
            <g key={segment.id}>
              <rect
                className="fill-e-fill-1 stroke-e-edge-strong"
                height={BAR_HEIGHT - 1}
                rx={3}
                strokeWidth={1}
                width={Math.max(segment.width - 1, 0)}
                x={segment.x + 0.5}
                y={0.5}
              />
              <rect
                className={TONE_FILLS[segment.tone]}
                height={BAR_HEIGHT}
                rx={3}
                width={segment.done}
                x={segment.x}
              />
            </g>
          ) : (
            <rect
              className={cn(TONE_FILLS[segment.tone])}
              height={BAR_HEIGHT}
              key={segment.id}
              rx={3}
              width={segment.width}
              x={segment.x}
            />
          )
        )}
      </svg>
    </div>
  );
}
