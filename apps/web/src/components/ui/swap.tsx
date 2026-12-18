import { cn } from "@ctrl-ui/react/lib/cn";
import type { DotGlyphName } from "@echo/ui/dot-glyphs";
import { DotIcon } from "@echo/ui/dot-icon";
import type { ReactNode } from "react";

interface SwapItem<TId extends string> {
  content: ReactNode;
  id: TId;
}

const hiddenStyles = {
  // Text only fades: shrinking words read as a glitch.
  fade: "opacity-0",
  scale: "scale-75 opacity-0",
} as const;

interface SwapProps<TId extends string> {
  className?: string;
  current: TId;
  hidden?: keyof typeof hiddenStyles;
  items: readonly SwapItem<TId>[];
}

// Every state stays mounted in one cell: the cell keeps the widest state's size and a change cross-fades.
export function Swap<TId extends string>({
  className,
  current,
  hidden = "fade",
  items,
}: SwapProps<TId>) {
  return (
    <span className={cn("grid", className)}>
      {items.map((item) => (
        <span
          aria-hidden={item.id !== current}
          className={cn(
            "col-start-1 row-start-1 transition-[opacity,scale] duration-(--e-dur-2)",
            item.id === current ? "scale-100 opacity-100" : hiddenStyles[hidden]
          )}
          key={item.id}
        >
          {item.content}
        </span>
      ))}
    </span>
  );
}

interface GlyphSwapProps {
  current: DotGlyphName;
  glyphs: readonly DotGlyphName[];
  size?: number;
}

export function GlyphSwap({ current, glyphs, size }: GlyphSwapProps) {
  return (
    <Swap
      className="place-items-center *:flex"
      current={current}
      hidden="scale"
      items={glyphs.map((glyph) => ({
        content: <DotIcon name={glyph} size={size} />,
        id: glyph,
      }))}
    />
  );
}
