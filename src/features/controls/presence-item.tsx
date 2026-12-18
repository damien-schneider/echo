import type { ReactNode } from "react";
import type { PresencePhase } from "@/features/controls/presence";
import { cn } from "@/lib/utils";

interface PresenceItemProps {
  as?: "div" | "li";
  children: ReactNode;
  className?: string;
  /** Accessible name of the item. */
  label?: string;
  /** row: height opens and closes so the rows below glide; inline: width does, so neighbours close up. */
  layout?: "inline" | "row";
  phase: PresencePhase;
}

/** The one enter/exit motion for list items a person adds or removes; items there at first render never animate. */
export function PresenceItem({
  as: Element = "div",
  children,
  className,
  label,
  layout = "row",
  phase,
}: PresenceItemProps) {
  const isLeaving = phase === "exiting";
  if (layout === "inline") {
    return (
      <Element
        aria-label={label}
        className={cn(
          "grid transition-[grid-template-columns,opacity,scale] duration-(--e-dur-2)",
          isLeaving
            ? "scale-92 grid-cols-[0fr] opacity-0 ease-(--e-ease-in)"
            : "grid-cols-[1fr] ease-(--e-ease-out)",
          phase === "added" &&
            "starting:scale-92 starting:grid-cols-[0fr] starting:opacity-0",
          className
        )}
        inert={isLeaving}
      >
        <div
          className={cn(
            "min-w-0",
            phase !== "initial" && "-m-2 overflow-hidden p-2"
          )}
        >
          {children}
        </div>
      </Element>
    );
  }
  return (
    <Element
      aria-label={label}
      className={cn(
        "grid transition-[grid-template-rows,opacity] duration-(--e-dur-2)",
        isLeaving
          ? "grid-rows-[0fr] opacity-0 ease-(--e-ease-in)"
          : "grid-rows-[1fr] ease-(--e-ease-out)",
        phase === "added" && "starting:grid-rows-[0fr] starting:opacity-0",
        className
      )}
      inert={isLeaving}
    >
      {/* the clip only exists while moving; its bleed keeps rings and shadows whole */}
      <div
        className={cn(
          "min-h-0",
          phase !== "initial" && "-m-2 overflow-hidden p-2"
        )}
      >
        {children}
      </div>
    </Element>
  );
}
