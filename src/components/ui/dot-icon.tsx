import type { ComponentProps } from "react";
import { DOT_GLYPHS, type DotGlyphName } from "@/components/ui/dot-glyphs";
import { cn } from "@/lib/utils";

interface DotIconProps
  extends Omit<ComponentProps<"svg">, "children" | "height" | "width"> {
  /** Names the icon for screen readers; without it the icon is decorative. */
  label?: string;
  name: DotGlyphName;
  /** Pixels; inside a ctrl-ui Button the button's icon knob sizes it instead. */
  size?: number;
}

export function DotIcon({
  name,
  size = 16,
  label,
  className,
  ...props
}: DotIconProps) {
  return (
    <svg
      aria-hidden={label ? undefined : true}
      aria-label={label}
      className={cn("shrink-0", className)}
      fill="currentColor"
      height={size}
      role="img"
      viewBox="0 0 16 16"
      width={size}
      {...props}
    >
      <path d={DOT_GLYPHS[name]} />
    </svg>
  );
}
