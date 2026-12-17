import type { ReactNode } from "react";
import { DotIcon } from "@/components/ui/dot-icon";
import { cn } from "@/lib/cn";
import type { DotGlyph } from "@/lib/dot-glyphs";

type IslandSize = "sm" | "lg";

const islandShapes: Record<IslandSize, string> = {
  lg: "mx-3 rounded-b-[32px] before:-left-3 before:size-3 before:bg-[radial-gradient(circle_at_0_100%,transparent_12px,var(--e-island)_12.5px)] after:-right-3 after:size-3 after:bg-[radial-gradient(circle_at_100%_100%,transparent_12px,var(--e-island)_12.5px)]",
  sm: "mx-2.5 rounded-b-[20px] before:-left-2.5 before:size-2.5 before:bg-[radial-gradient(circle_at_0_100%,transparent_10px,var(--e-island)_10.5px)] after:-right-2.5 after:size-2.5 after:bg-[radial-gradient(circle_at_100%_100%,transparent_10px,var(--e-island)_10.5px)]",
};

interface IslandProps {
  children: ReactNode;
  className?: string;
  size?: IslandSize;
}

// Notch that hangs from the screen edge; always dark, whatever the page theme.
export function Island({ children, className, size = "sm" }: IslandProps) {
  return (
    <div
      className={cn(
        "dark relative bg-island text-fg-1 before:absolute before:top-0 after:absolute after:top-0",
        islandShapes[size],
        className
      )}
    >
      {children}
    </div>
  );
}

export function IslandLevelLine({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "absolute bottom-0 left-1/2 h-px -translate-x-1/2 animate-level bg-linear-to-r from-haze-0 via-lit to-haze-0",
        className
      )}
    />
  );
}

// Decorative: island mock-ups show controls but are not interactive.
export function IslandButton({
  glyph,
  tone,
  className,
}: {
  className?: string;
  glyph: DotGlyph;
  tone: "raised" | "primary" | "ghost";
}) {
  return (
    <span
      className={cn(
        "flex size-7 items-center justify-center rounded-full",
        tone === "raised" &&
          "bg-linear-to-b from-raised-hi to-raised text-fg-1 shadow-raised",
        tone === "primary" &&
          "bg-linear-to-b from-lit to-lit-low text-on-lit shadow-lit",
        tone === "ghost" && "text-fg-2",
        className
      )}
    >
      <DotIcon className="size-[13px]" glyph={glyph} />
    </span>
  );
}
