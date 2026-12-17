import { cn } from "@/lib/cn";
import { type DotGlyph, dotGlyphs } from "@/lib/dot-glyphs";

interface DotIconProps {
  className?: string;
  glyph: DotGlyph;
  label?: string;
}

export function DotIcon({ glyph, className, label }: DotIconProps) {
  return (
    <svg
      aria-hidden={label ? undefined : true}
      aria-label={label}
      className={cn("size-4 shrink-0", className)}
      data-slot="icon"
      fill="currentColor"
      role={label ? "img" : undefined}
      viewBox="0 0 16 16"
    >
      <path d={dotGlyphs[glyph]} />
    </svg>
  );
}
