import { cn } from "@ctrl-ui/react/lib/cn";
import { Fragment } from "react";
import { useProgressiveCount } from "@/components/motion/use-progressive-count";
import { DotWaveform } from "@/components/product/dot-waveform";
import {
  Island,
  IslandButton,
  IslandLevelLine,
} from "@/components/product/island";
import {
  dictatedWords,
  type HeroStep,
  isIslandOpen,
  wordIntervalMs,
} from "@/features/home/hero/hero-script";

type HeardWords = typeof dictatedWords;

interface HeroIslandProps {
  step: HeroStep;
  words: HeardWords;
}

// One count drives both islands, so whichever the breakpoint shows is in sync.
export function useHeardWords({
  isPlaying,
  step,
}: {
  isPlaying: boolean;
  step: HeroStep;
}): HeardWords {
  const streamed = useProgressiveCount({
    intervalMs: wordIntervalMs,
    isActive: step === "listening",
    isPlaying,
    total: dictatedWords.length,
  });
  if (step === "listening") {
    return dictatedWords.slice(0, streamed);
  }
  return step === "cleared" ? [] : dictatedWords;
}

// New words fade in at the end of the line; the line follows the latest word like the app.
function LiveLine({
  className,
  words,
}: {
  className: string;
  words: HeardWords;
}) {
  return (
    <span
      className={cn(
        "absolute flex items-center justify-end overflow-hidden",
        className
      )}
    >
      <span className="whitespace-nowrap text-e-fg-1">
        {words.map((word, position) => (
          <Fragment key={word.id}>
            {position > 0 && " "}
            <span className="starting:opacity-0 transition-opacity duration-(--e-dur-2)">
              {word.text}
            </span>
          </Fragment>
        ))}
      </span>
      <span className="absolute inset-y-0 left-0 w-1/3 bg-linear-to-r from-15% from-e-island to-transparent" />
    </span>
  );
}

// Grows out of the notch to listen and folds back into it once the text is pasted.
function foldClasses(step: HeroStep) {
  return isIslandOpen(step)
    ? "scale-100 ease-(--e-ease-out)"
    : "scale-x-[0.2] scale-y-[0.06] ease-(--e-ease-in)";
}

function contentClasses(step: HeroStep) {
  return isIslandOpen(step)
    ? "opacity-100 delay-(--e-dur-1) duration-(--e-dur-2)"
    : "opacity-0 duration-(--e-dur-1)";
}

export function HeroIsland({ step, words }: HeroIslandProps) {
  return (
    <div
      aria-label="Echo’s island at the top of the screen, showing your words live as you dictate"
      className="absolute top-0 left-1/2 z-50 hidden origin-top -translate-x-1/2 scale-75 min-[1180px]:block min-[1400px]:scale-100"
      role="img"
    >
      <Island
        className={cn(
          "h-[112px] w-[560px] origin-top transition-[scale] duration-(--e-dur-3)",
          foldClasses(step)
        )}
        size="lg"
      >
        <span
          className={cn(
            "absolute inset-0 transition-opacity",
            contentClasses(step)
          )}
        >
          <span className="absolute inset-x-[60px] bottom-0 h-14 bg-[radial-gradient(ellipse_50%_100%_at_50%_100%,var(--e-haze-2),var(--e-haze-0))]" />
          <IslandButton
            className="absolute top-3 left-3"
            glyph="close"
            variant="surface"
          />
          <DotWaveform
            bars={12}
            className="absolute top-[14px] left-1/2 -translate-x-1/2"
            isLive={step === "listening"}
          />
          <IslandButton
            className="absolute top-3 right-3"
            glyph="check"
            variant="solid"
          />
          <LiveLine
            className="inset-x-5 top-[50px] h-10 text-[19px] tracking-[-0.2px]"
            words={words}
          />
          <IslandLevelLine className="w-[300px]" />
        </span>
      </Island>
    </div>
  );
}

// Narrow screens: a smaller island hangs from the mock window's own top edge.
export function HeroWindowIsland({ step, words }: HeroIslandProps) {
  return (
    <div className="absolute top-0 left-1/2 z-10 -translate-x-1/2 min-[1180px]:hidden">
      <Island
        className={cn(
          "h-11 w-[180px] origin-top transition-[scale] duration-(--e-dur-3)",
          foldClasses(step)
        )}
      >
        <span
          className={cn(
            "absolute inset-0 transition-opacity",
            contentClasses(step)
          )}
        >
          <DotWaveform
            bars={6}
            className="absolute top-2.5 left-3.5"
            isLive={step === "listening"}
          />
          <LiveLine
            className="top-2.5 right-3.5 left-[58px] h-6 text-[13px]"
            words={words}
          />
          <IslandLevelLine className="w-[90px]" />
        </span>
      </Island>
    </div>
  );
}
