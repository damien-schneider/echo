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
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  /** Seconds. */
  duration: number;
  /** Seconds under the pointer while it hovers, null once it leaves. */
  onHover?: (seconds: number | null) => void;
  onSeek: (seconds: number) => void;
  /** Seconds. */
  position: number;
}

type SeekPointerOptions = Pick<
  SeekSurfaceProps,
  "duration" | "onHover" | "onSeek"
>;

// Hovering previews a time; pressing seeks, and dragging keeps seeking until release.
const useSeekPointer = ({ duration, onHover, onSeek }: SeekPointerOptions) => {
  const [hover, setHover] = useState({ at: 0, shown: false });
  const fractionOf = (event: PointerEvent<HTMLDivElement>) =>
    fractionAcross(event.clientX, event.currentTarget.getBoundingClientRect());
  return {
    hover,
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      event.currentTarget.setPointerCapture(event.pointerId);
      onSeek(fractionOf(event) * duration);
    },
    onPointerLeave: () => {
      setHover((last) => ({ ...last, shown: false }));
      onHover?.(null);
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      const at = fractionOf(event);
      setHover({ at, shown: true });
      onHover?.(at * duration);
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        onSeek(at * duration);
      }
    },
  };
};

const HoverLine = ({ at, shown }: { at: number; shown: boolean }) => (
  <svg
    aria-hidden="true"
    className={cn(
      "pointer-events-none absolute inset-0 size-full overflow-visible transition-opacity duration-(--e-dur-1) ease-(--e-ease-out)",
      shown ? "opacity-100" : "opacity-0"
    )}
  >
    <rect className="fill-e-fg-3" height="100%" width={1} x={`${at * 100}%`} />
  </svg>
);

export function SeekSurface({
  children,
  className,
  disabled = false,
  duration,
  onHover,
  onSeek,
  position,
}: SeekSurfaceProps) {
  const pointer = useSeekPointer({ duration, onHover, onSeek });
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
        "focus-ring relative touch-none rounded-sm transition-shadow duration-(--e-dur-1) ease-(--e-ease-out)",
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
      {children}
      <HoverLine at={pointer.hover.at} shown={pointer.hover.shown} />
    </div>
  );
}
