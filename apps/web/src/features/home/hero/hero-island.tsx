import { cn } from "@ctrl-ui/react/lib/cn";
import { DotWaveform } from "@/components/product/dot-waveform";
import {
  FoldingIsland,
  IslandButton,
  IslandLevelLine,
} from "@/components/product/island";
import { LiveLine, useStreamedWords } from "@/components/product/live-line";
import {
  dictatedWords,
  type HeroStep,
  isIslandOpen,
  wordIntervalMs,
} from "@/features/home/hero/hero-script";
import type { StaggerWord } from "@/lib/stagger";

type HeardWords = readonly StaggerWord[];

// From 1360 px the header leaves room for the island at the top of the screen; narrower, it hangs from the mail window.
export const islandPlacement = {
  screen: "hidden min-[1360px]:block",
  window: "min-[1360px]:hidden",
} as const;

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
  const words = useStreamedWords({
    intervalMs: wordIntervalMs,
    isPlaying,
    isStreaming: step === "listening",
    words: dictatedWords,
  });
  return step === "cleared" ? [] : words;
}

export function HeroIsland({ step, words }: HeroIslandProps) {
  const isOpen = isIslandOpen(step);
  return (
    <div
      aria-label="Echo’s island at the top of the screen, showing your words live as you dictate"
      className={cn(
        "pointer-events-none absolute top-0 left-1/2 z-50 -translate-x-1/2",
        islandPlacement.screen
      )}
      role="img"
    >
      {/* As wide as the gap between the header's link groups allows, up to the design's 560 px. */}
      <FoldingIsland
        className="h-[112px] w-[min(560px,calc(100cqw-1000px))]"
        isOpen={isOpen}
        size="lg"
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
          className="type-heading absolute inset-x-5 top-[50px] h-10 font-normal tracking-[-0.2px]"
          isStreaming={step === "listening"}
          words={words}
        />
        <IslandLevelLine className="w-[54%]" />
      </FoldingIsland>
    </div>
  );
}

export function HeroWindowIsland({ step, words }: HeroIslandProps) {
  const isOpen = isIslandOpen(step);
  return (
    <div
      className={cn(
        "absolute top-0 left-1/2 z-10 -translate-x-1/2",
        islandPlacement.window
      )}
    >
      <FoldingIsland className="h-11 w-[180px]" isOpen={isOpen}>
        <DotWaveform
          bars={6}
          className="absolute top-2.5 left-3.5"
          isLive={step === "listening"}
        />
        <LiveLine
          className="type-label absolute top-2.5 right-3.5 left-[58px] h-6"
          isStreaming={step === "listening"}
          words={words}
        />
        <IslandLevelLine className="w-[90px]" />
      </FoldingIsland>
    </div>
  );
}
