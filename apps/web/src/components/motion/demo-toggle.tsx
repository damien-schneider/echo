import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import type { Stage } from "@/components/motion/use-stage";
import { GlyphSwap } from "@/components/ui/glyph-swap";

// Spread on a demo's root: data-stage drives its CSS, data-playing pauses its loops.
export function demoAttributes(stage: Pick<Stage<string>, "id" | "isPlaying">) {
  return {
    "data-demo": "",
    "data-playing": stage.isPlaying,
    "data-stage": stage.id,
  } as const;
}

interface DemoToggleProps {
  className?: string;
  stage: Pick<Stage<string>, "canPause" | "isPaused" | "togglePause">;
}

// Looping demos can be paused (WCAG 2.2.2); reduced motion has nothing to pause.
export function DemoToggle({ className, stage }: DemoToggleProps) {
  return (
    <span
      className={cn(
        "transition-opacity duration-(--e-dur-2)",
        stage.canPause ? "opacity-100" : "invisible opacity-0",
        className
      )}
    >
      <Button
        aria-label={
          stage.isPaused ? "Play the animation" : "Pause the animation"
        }
        iconOnly
        onClick={stage.togglePause}
        size="md"
        variant="ghost"
      >
        <GlyphSwap
          current={stage.isPaused ? "play" : "pause"}
          glyphs={["pause", "play"]}
        />
      </Button>
    </span>
  );
}
