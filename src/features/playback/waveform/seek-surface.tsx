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
import { cn } from "@/lib/utils";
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

/** Slider over a recording's drawing: hover marks a spot, click or drag moves the playhead, arrows step 5 s, Home/End jump. */
export function SeekSurface({
  children,
  className,
  disabled = false,
  duration,
  onHover,
  onSeek,
  position,
}: SeekSurfaceProps) {
  const [hover, setHover] = useState({ at: 0, shown: false });
  const inactive = disabled || duration <= 0;
  const fractionOf = (event: PointerEvent<HTMLDivElement>) =>
    fractionAcross(event.clientX, event.currentTarget.getBoundingClientRect());
  const track = (event: PointerEvent<HTMLDivElement>) => {
    const at = fractionOf(event);
    setHover({ at, shown: true });
    onHover?.(at * duration);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      onSeek(at * duration);
    }
  };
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
      onPointerDown={
        inactive
          ? undefined
          : (event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              onSeek(fractionOf(event) * duration);
            }
      }
      onPointerLeave={() => {
        setHover((last) => ({ ...last, shown: false }));
        onHover?.(null);
      }}
      onPointerMove={inactive ? undefined : track}
      role="slider"
      tabIndex={0}
    >
      {children}
      <svg
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 size-full overflow-visible transition-opacity duration-(--e-dur-1) ease-(--e-ease-out)",
          hover.shown ? "opacity-100" : "opacity-0"
        )}
      >
        <rect
          className="fill-e-fg-3"
          height="100%"
          width={1}
          x={`${hover.at * 100}%`}
        />
      </svg>
    </div>
  );
}
