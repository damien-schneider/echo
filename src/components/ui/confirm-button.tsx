import { Button, type ButtonProps } from "@ctrl-ui/react/ui/button";
import type { DotGlyphName } from "@/components/ui/dot-glyphs";
import { DotIcon } from "@/components/ui/dot-icon";
import { useSecondClickConfirmation } from "@/hooks/use-second-click-confirmation";

interface ConfirmButtonProps {
  /** Shown while waiting for the second click; icon-only buttons turn to a check. */
  confirmLabel?: string;
  disabled?: boolean;
  glyph?: DotGlyphName;
  iconOnly?: boolean;
  label: string;
  onConfirm: () => Promise<void>;
  size?: ButtonProps["size"];
  /** What the button acts on, for its accessible name ("Remove Small"). */
  subject?: string;
  variant?: ButtonProps["variant"];
}

/** Pill or icon button that asks for a second click before a destructive action. */
export function ConfirmButton({
  confirmLabel = "Sure?",
  disabled = false,
  glyph = "trash",
  iconOnly = false,
  label,
  onConfirm,
  size = "md",
  subject,
  variant = "ghost",
}: ConfirmButtonProps) {
  const { isAwaitingConfirmation, isRunning, runOnSecondClick } =
    useSecondClickConfirmation();
  const name = subject ? `${label} ${subject}` : label;
  const text = isAwaitingConfirmation ? confirmLabel : label;
  return (
    <Button
      aria-label={
        isAwaitingConfirmation ? `${name}: click again to confirm` : name
      }
      disabled={disabled || isRunning}
      iconOnly={iconOnly}
      onClick={() => {
        runOnSecondClick(onConfirm).catch(() => undefined);
      }}
      size={size}
      title={iconOnly ? text : undefined}
      tone={isAwaitingConfirmation ? "danger" : "neutral"}
      variant={variant}
    >
      <DotIcon name={iconOnly && isAwaitingConfirmation ? "check" : glyph} />
      {iconOnly ? null : text}
    </Button>
  );
}
