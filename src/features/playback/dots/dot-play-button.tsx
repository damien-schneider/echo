import { cn } from "@ctrl-ui/react/lib/cn";
import {
  columnPath,
  DOTS,
  HEIGHT,
  matrixPath,
  PITCH,
} from "@/features/playback/dots/dot-matrix";

const MATRIX = matrixPath(HEIGHT / PITCH);
const TRIANGLE = [
  columnPath(3, 3),
  columnPath(4, 2),
  columnPath(5, 1),
  columnPath(6, 0),
].join("");
const TWO_BARS = [2, 3, 5, 6].map((column) => columnPath(column, 2)).join("");

interface DotPlayButtonProps {
  disabled?: boolean;
  label: string;
  onClick?: () => void;
  playing?: boolean;
}

/** Play or pause, drawn on the same dot display as the waveform beside it. */
export function DotPlayButton({
  disabled,
  label,
  onClick,
  playing = false,
}: DotPlayButtonProps) {
  return (
    <button
      aria-label={label}
      className="pressable group/play block shrink-0 rounded-lg"
      disabled={disabled}
      onClick={onClick}
      type="button"
    >
      <svg aria-hidden="true" className="block" height={HEIGHT} width={HEIGHT}>
        <path
          className={cn(
            DOTS,
            "stroke-e-fill-2 transition-[stroke] group-enabled/play:group-hover/play:stroke-e-fill-3"
          )}
          d={MATRIX}
        />
        <path
          className={cn(
            DOTS,
            "stroke-e-lit group-disabled/play:stroke-e-fg-4",
            playing && "drop-shadow-[0_0_4px_var(--e-glow-3)]"
          )}
          d={playing ? TWO_BARS : TRIANGLE}
        />
      </svg>
    </button>
  );
}
