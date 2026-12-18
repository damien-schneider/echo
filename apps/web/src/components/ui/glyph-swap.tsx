import { cn } from "@ctrl-ui/react/lib/cn";
import type { DotGlyphName } from "@echo/ui/dot-glyphs";
import { DotIcon } from "@echo/ui/dot-icon";

interface GlyphSwapProps {
  current: DotGlyphName;
  glyphs: readonly DotGlyphName[];
  size?: number;
}

// Every glyph stays mounted in one cell, so a swap cross-fades instead of popping.
export function GlyphSwap({ current, glyphs, size }: GlyphSwapProps) {
  return (
    <span aria-hidden="true" className="grid place-items-center">
      {glyphs.map((glyph) => (
        <DotIcon
          className={cn(
            "col-start-1 row-start-1 transition-[opacity,scale] duration-(--e-dur-2)",
            glyph === current ? "scale-100 opacity-100" : "scale-75 opacity-0"
          )}
          key={glyph}
          name={glyph}
          size={size}
        />
      ))}
    </span>
  );
}
