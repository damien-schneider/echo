import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { formatClock } from "@/lib/utils/time-format";

const KEY_STEP_SECONDS = 5;

const clampFraction = (fraction: number) => Math.min(1, Math.max(0, fraction));

const fractionAt = (event: PointerEvent<HTMLDivElement>) => {
  const box = event.currentTarget.getBoundingClientRect();
  return box.width > 0
    ? clampFraction((event.clientX - box.left) / box.width)
    : 0;
};

interface SeekSliderProps {
  /** Drawing of the recording, given where the pointer is (0–1), or null when it is away. */
  children: (hoveredAt: number | null) => ReactNode;
  className?: string;
  /** Seconds. */
  length: number;
  onSeek: (seconds: number) => void;
  /** Seconds. */
  position: number;
}

/** Playback position of a recording: click, drag, arrow keys, Home and End. */
export function SeekSlider({
  children,
  className,
  length,
  onSeek,
  position,
}: SeekSliderProps) {
  const [hoveredAt, setHoveredAt] = useState<number | null>(null);
  const seekWithKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    const targets: Record<string, number> = {
      ArrowLeft: position - KEY_STEP_SECONDS,
      ArrowRight: position + KEY_STEP_SECONDS,
      End: length,
      Home: 0,
    };
    const target = targets[event.key];
    if (target !== undefined) {
      event.preventDefault();
      onSeek(Math.min(length, Math.max(0, target)));
    }
  };
  return (
    <div
      aria-label="Playback position"
      aria-valuemax={Math.round(length)}
      aria-valuemin={0}
      aria-valuenow={Math.round(position)}
      aria-valuetext={`${formatClock(position)} of ${formatClock(length)}`}
      className={cn(
        "min-w-0 flex-1 cursor-pointer touch-none rounded-sm outline-none focus-visible:outline-(--focus-ring) focus-visible:outline-2 focus-visible:outline-offset-4",
        className
      )}
      onKeyDown={seekWithKeys}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        onSeek(fractionAt(event) * length);
      }}
      onPointerLeave={() => setHoveredAt(null)}
      onPointerMove={(event) => {
        const fraction = fractionAt(event);
        setHoveredAt(fraction);
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          onSeek(fraction * length);
        }
      }}
      role="slider"
      tabIndex={0}
    >
      {children(hoveredAt)}
    </div>
  );
}
