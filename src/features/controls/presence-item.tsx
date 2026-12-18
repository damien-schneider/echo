import { cn } from "@ctrl-ui/react/lib/cn";
import type { ReactNode } from "react";
import type { PresencePhase } from "@/features/controls/presence";

interface PresenceItemProps {
  as?: "div" | "li";
  children: ReactNode;
  className?: string;
  label?: string;
  /** row: height opens and closes so the rows below glide; inline: width does, so neighbours close up. */
  layout?: "inline" | "row";
  phase: PresencePhase;
}

// Exits ease out too: the fade ends before the closing clip reaches the content, and neighbours glide to rest.
const MOTION = {
  inline: {
    clip: "min-w-0",
    entering: "starting:scale-92 starting:grid-cols-[0fr] starting:opacity-0",
    leaving: "scale-92 grid-cols-[0fr] opacity-0",
    shown: "grid-cols-[1fr]",
    track:
      "transition-[grid-template-columns,opacity,scale] duration-(--e-dur-2) ease-(--e-ease-out)",
  },
  row: {
    clip: "min-h-0",
    entering: "starting:grid-rows-[0fr] starting:opacity-0",
    leaving: "grid-rows-[0fr] opacity-0",
    shown: "grid-rows-[1fr]",
    track:
      "[transition:grid-template-rows_var(--e-dur-3)_var(--e-ease-out),opacity_var(--e-dur-2)_var(--e-ease-out)]",
  },
};

/** Items there at first render never animate. */
export function PresenceItem({
  as: Element = "div",
  children,
  className,
  label,
  layout = "row",
  phase,
}: PresenceItemProps) {
  const isLeaving = phase === "exiting";
  const motion = MOTION[layout];
  return (
    <Element
      aria-label={label}
      className={cn(
        "grid",
        motion.track,
        isLeaving ? motion.leaving : motion.shown,
        phase === "added" && motion.entering,
        className
      )}
      inert={isLeaving}
    >
      {/* the clip only exists while moving; its bleed keeps rings and shadows whole */}
      <div
        className={cn(
          motion.clip,
          phase !== "initial" && "-m-2 overflow-hidden p-2"
        )}
      >
        {children}
      </div>
    </Element>
  );
}
