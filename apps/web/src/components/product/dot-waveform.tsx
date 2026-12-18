import { cn } from "@ctrl-ui/react/lib/cn";

// Peak heights and timings vary per bar so the loop never reads as a pattern.
const voiceBars = [
  "h-[10px] [animation-duration:0.9s] [animation-delay:-0.2s]",
  "h-[16px] [animation-duration:1.1s] [animation-delay:-0.5s]",
  "h-[22px] [animation-duration:0.8s] [animation-delay:-0.1s]",
  "h-[14px] [animation-duration:1.25s] [animation-delay:-0.7s]",
  "h-[8px] [animation-duration:0.95s] [animation-delay:-0.35s]",
  "h-[18px] [animation-duration:1.05s] [animation-delay:-0.6s]",
  "h-[24px] [animation-duration:0.85s] [animation-delay:-0.25s]",
  "h-[12px] [animation-duration:1.2s] [animation-delay:-0.9s]",
  "h-[20px] [animation-duration:0.9s] [animation-delay:-0.45s]",
  "h-[9px] [animation-duration:1.15s] [animation-delay:-0.15s]",
  "h-[15px] [animation-duration:0.8s] [animation-delay:-0.55s]",
  "h-[21px] [animation-duration:1s] [animation-delay:-0.3s]",
] as const;

interface DotWaveformProps {
  bars?: number;
  className?: string;
  isLive: boolean;
}

// Silence is a row of dots; speech grows them into round bars, the app's dot-matrix voice.
export function DotWaveform({ bars = 9, className, isLive }: DotWaveformProps) {
  return (
    <span
      aria-hidden="true"
      className={cn("flex h-6 items-center gap-[3px]", className)}
    >
      {voiceBars.slice(0, bars).map((bar) => (
        <span
          className="grid h-full w-[3px] place-items-center *:col-start-1 *:row-start-1"
          key={bar}
        >
          <span
            className={cn(
              "size-[3px] rounded-full bg-e-fg-3 transition-opacity duration-(--e-dur-2)",
              isLive ? "opacity-0" : "opacity-100"
            )}
          />
          <span
            className={cn(
              "w-[3px] animate-voice rounded-full bg-e-fg-1 transition-opacity duration-(--e-dur-2)",
              bar,
              isLive ? "opacity-100" : "opacity-0 [animation-play-state:paused]"
            )}
          />
        </span>
      ))}
    </span>
  );
}
