import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import { formatClock } from "@/lib/utils/time-format";

export function PlaybackTime({
  className,
  seconds,
}: {
  className?: string;
  seconds: number;
}) {
  return (
    <span className={cn("type-time", className)}>{formatClock(seconds)}</span>
  );
}

interface PlayCapsuleProps {
  label: string;
  onClick: () => void;
  playing: boolean;
  /** Length, or the playhead once the recording is loaded. */
  seconds: number;
}

export function PlayCapsule({
  label,
  onClick,
  playing,
  seconds,
}: PlayCapsuleProps) {
  return (
    <Button
      aria-label={label}
      onClick={onClick}
      size="sm"
      variant={playing ? "solid" : "surface"}
    >
      <DotIcon name={playing ? "pause" : "play"} />
      <PlaybackTime
        className="font-medium tracking-[-0.1px]"
        seconds={seconds}
      />
    </Button>
  );
}
