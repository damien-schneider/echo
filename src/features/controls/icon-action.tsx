import { cn } from "@ctrl-ui/react/lib/cn";
import { Button, type ButtonProps } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import type { DotGlyphName } from "@echo/ui/dot-glyphs";
import { DotIcon } from "@echo/ui/dot-icon";
import { type Ref, useState } from "react";
import { useHasChanged } from "@/hooks/use-has-changed";

interface IconActionProps {
  /** Pulses the glyph and blocks clicks while the action runs. */
  busy?: boolean;
  disabled?: boolean;
  glyph: DotGlyphName;
  label: string;
  onClick: () => void;
  /** Keeps the tooltip shown, e.g. while a second click is awaited. */
  pinTooltip?: boolean;
  ref?: Ref<HTMLButtonElement>;
  /** sm only in the title bar. */
  size?: Extract<ButtonProps["size"], "md" | "sm">;
  tone?: ButtonProps["tone"];
  tooltip?: string;
  variant?: ButtonProps["variant"];
}

export function IconAction({
  busy = false,
  disabled = false,
  glyph,
  label,
  onClick,
  pinTooltip = false,
  ref,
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
            ref={ref}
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
