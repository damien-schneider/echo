import { cn } from "@/lib/utils";
import { formatClock } from "@/lib/utils/time-format";

interface SpeakerLineProps {
  /** The line being said or played right now. */
  isCurrent: boolean;
  speaker: string;
  startMs: number;
}

/** Who speaks and when, above what they say. */
export const SpeakerLine = ({
  isCurrent,
  speaker,
  startMs,
}: SpeakerLineProps) => (
  <span className="flex items-baseline gap-2 text-[12px]">
    <span
      className={cn("font-medium", isCurrent ? "text-e-fg-1" : "text-e-fg-2")}
    >
      {speaker}
    </span>{" "}
    <span className="type-mono text-[11px] text-e-fg-3">
      {formatClock(startMs / 1000)}
    </span>
  </span>
);
