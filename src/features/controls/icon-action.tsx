import { Button, type ButtonProps } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { useState } from "react";
import type { DotGlyphName } from "@/components/ui/dot-glyphs";
import { DotIcon } from "@/components/ui/dot-icon";
import { useHasChanged } from "@/hooks/use-has-changed";
import { cn } from "@/lib/utils";

export interface IconActionProps {
  /** Pulses the glyph and blocks clicks while the action runs. */
  busy?: boolean;
  disabled?: boolean;
  glyph: DotGlyphName;
  /** Accessible name and tooltip. */
  label: string;
  onClick: () => void;
  /** Keeps the tooltip shown, e.g. while a second click is awaited. */
  pinTooltip?: boolean;
  /** md for page and row actions (D1); sm only in the title bar. */
  size?: Extract<ButtonProps["size"], "md" | "sm">;
  tone?: ButtonProps["tone"];
  /** Tooltip text when it differs from the accessible name. */
  tooltip?: string;
  variant?: ButtonProps["variant"];
}

/** Icon-only button whose name shows as a tooltip on hover and focus. */
export function IconAction({
  busy = false,
  disabled = false,
  glyph,
  label,
  onClick,
  pinTooltip = false,
  size = "md",
  tone = "neutral",
  tooltip = label,
  variant = "ghost",
}: IconActionProps) {
  const [hovered, setHovered] = useState(false);
  const swapsGlyph = useHasChanged(glyph);
  return (
    <Tooltip onOpenChange={setHovered} open={hovered || pinTooltip}>
      <TooltipTrigger
        render={
          <Button
            aria-label={label}
            disabled={disabled || busy}
            iconOnly
            onClick={onClick}
            size={size}
            tone={tone}
            variant={variant}
          />
        }
      >
        <DotIcon
          className={cn(swapsGlyph && "e-enter", busy && "animate-pulse")}
          key={glyph}
          name={glyph}
        />
      </TooltipTrigger>
      <TooltipContent>{tooltip}</TooltipContent>
    </Tooltip>
  );
}
