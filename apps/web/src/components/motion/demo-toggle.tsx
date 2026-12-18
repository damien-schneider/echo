import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import type { Stage } from "@/components/motion/use-stage";
import { GlyphSwap } from "@/components/ui/swap";

// Spread on a demo's root: data-stage drives its CSS, data-playing pauses every loop inside it.
export function demoAttributes(stage: Pick<Stage<string>, "id" | "isPlaying">) {
  return {
    "data-demo": "",
    "data-playing": stage.isPlaying,
    "data-stage": stage.id,
  } as const;
}

// Every demo is framed alike, so its pause control sits in the same corner everywhere.
export const stageFrameClass =
  "rounded-[24px] bg-e-surface shadow-(--e-stage-shadow)";

interface DemoToggleProps {
  stage: Pick<Stage<string>, "canPause" | "isPaused" | "togglePause">;
}

// WCAG 2.2.2 pause, bottom right of the frame: 36 px (44 px on touch) shares the 24 px corner's centre.
export function DemoToggle({ stage }: DemoToggleProps) {
  return (
    <span
      className={cn(
        "absolute pointer-coarse:right-0.5 right-1.5 bottom-1.5 pointer-coarse:bottom-0.5 transition-[opacity,visibility] duration-(--e-dur-2)",
        stage.canPause ? "opacity-100" : "invisible opacity-0"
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
