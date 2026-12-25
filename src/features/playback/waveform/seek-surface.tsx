import { cn } from "@ctrl-ui/react/lib/cn";
import {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useState,
} from "react";
import {
  fractionAcross,
  seekTargetForKey,
} from "@/features/playback/waveform/seek-keys";
import { formatClock } from "@/lib/utils/time-format";

interface SeekSurfaceProps {
  /** Drawing of the recording, given where the pointer aims (0–1), or null when it is away. */
  children: (hoveredAt: number | null) => ReactNode;
  className?: string;
  disabled?: boolean;
  /** Seconds. */
  duration: number;
  onSeek: (seconds: number) => void;
  /** Seconds. */
  position: number;
}

type SeekPointerOptions = Pick<SeekSurfaceProps, "duration" | "onSeek">;

// Hovering previews a time; pressing seeks, and dragging keeps seeking until release.
const useSeekPointer = ({ duration, onSeek }: SeekPointerOptions) => {
  const [hoveredAt, setHoveredAt] = useState<number | null>(null);
  const fractionOf = (event: PointerEvent<HTMLDivElement>) =>
    fractionAcross(event.clientX, event.currentTarget.getBoundingClientRect());
  return {
    hoveredAt,
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      onSeek(fractionOf(event) * duration);
    },
    onPointerLeave: () => setHoveredAt(null),
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      const at = fractionOf(event);
      setHoveredAt(at);
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        onSeek(at * duration);
      }
    },
  };
};

export function SeekSurface({
  children,
  className,
  disabled = false,
  duration,
  onSeek,
  position,
}: SeekSurfaceProps) {
  const pointer = useSeekPointer({ duration, onSeek });
  const inactive = disabled || duration <= 0;
  const seekWithKeys = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = seekTargetForKey(event.key, { duration, position });
    if (target !== null) {
      event.preventDefault();
      onSeek(target);
    }
  };
  return (
    <div
      aria-disabled={inactive ? true : undefined}
      aria-label="Playback position"
      aria-valuemax={Math.round(duration)}
      aria-valuemin={0}
      aria-valuenow={Math.round(position)}
      aria-valuetext={`${formatClock(position)} of ${formatClock(duration)}`}
      className={cn(
        "focus-ring min-w-0 flex-1 touch-none rounded-sm",
        inactive ? "cursor-default" : "cursor-pointer",
        className
      )}
      onKeyDown={inactive ? undefined : seekWithKeys}
      onPointerDown={inactive ? undefined : pointer.onPointerDown}
      onPointerLeave={pointer.onPointerLeave}
      onPointerMove={inactive ? undefined : pointer.onPointerMove}
      role="slider"
      tabIndex={0}
    >
      {children(pointer.hoveredAt)}
    </div>
  );
}
