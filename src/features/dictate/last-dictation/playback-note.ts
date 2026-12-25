import { formatClock } from "@/lib/utils/time-format";

interface PlaybackSeconds {
  /** 0 while the length isn't known. */
  duration: number;
  position: number;
}

/** "0:12", then "0:03 of 0:12" once it has started. */
export const playbackNote = ({ duration, position }: PlaybackSeconds) =>
  [position, duration]
    .filter((seconds) => seconds > 0)
    .map(formatClock)
    .join(" of ");
