import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@/components/ui/dot-icon";
import { cn } from "@/lib/utils";
import { formatClock } from "@/lib/utils/time-format";

/** A recording's length or playhead, in the one mono style every player uses. */
export function PlaybackTime({
  className,
  seconds,
}: {
  className?: string;
  seconds: number;
}) {
  return (
    <span className={cn("font-mono text-[11px] tabular-nums", className)}>
      {formatClock(seconds)}
    </span>
  );
}

interface PlayCapsuleProps {
  /** Accessible name, e.g. "Play recording". */
  label: string;
  onClick: () => void;
  playing: boolean;
  /** Length, or the playhead once the recording is loaded. */
  seconds: number;
}

/** Play/pause pill with the recording's time; lit while it plays. */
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
