import { cn } from "@ctrl-ui/react/lib/cn";
import { formatClockMs } from "@/lib/utils/time-format";

interface SpeakerLineProps {
  /** The line being said or played right now. */
  isCurrent: boolean;
  speaker: string;
  startMs: number;
}

/** Who speaks and when, above what they say. */
export function SpeakerLine({ isCurrent, speaker, startMs }: SpeakerLineProps) {
  return (
    <span className="type-row-desc flex items-baseline gap-2">
      <span
        className={cn(
          "font-medium transition-colors duration-(--e-dur-3) ease-(--e-ease-out)",
          isCurrent ? "text-e-fg-1" : "text-e-fg-2"
        )}
      >
        {speaker}
      </span>{" "}
      <span className="type-time text-e-fg-3">{formatClockMs(startMs)}</span>
    </span>
  );
}
