import { cn } from "@ctrl-ui/react/lib/cn";
import type { DotGlyphName } from "@echo/ui/dot-glyphs";
import { DotIcon } from "@echo/ui/dot-icon";
import type { ReactNode } from "react";
import { MockButton } from "@/components/product/mock-button";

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
        "dark relative bg-e-island text-e-fg-1 before:absolute before:top-0 after:absolute after:top-0",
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
        "absolute bottom-0 left-1/2 h-px -translate-x-1/2 animate-level bg-linear-to-r from-e-haze-0 via-e-lit to-e-haze-0",
        className
      )}
    />
  );
}

export function IslandButton({
  glyph,
  variant,
  className,
}: {
  className?: string;
  glyph: DotGlyphName;
  variant: "surface" | "solid" | "ghost";
}) {
  return (
    <MockButton className={className} iconOnly variant={variant}>
      <DotIcon name={glyph} />
    </MockButton>
  );
}
