import { Button, type ButtonProps } from "@ctrl-ui/react/ui/button";
import type { DotGlyphName } from "@/components/ui/dot-glyphs";
import { DotIcon } from "@/components/ui/dot-icon";
import { useSecondClickConfirmation } from "@/hooks/use-second-click-confirmation";

interface ConfirmButtonProps {
  disabled?: boolean;
  glyph: DotGlyphName;
  label: string;
  onConfirm: () => Promise<void>;
  /** Names what the button acts on, for screen readers ("Remove Small"). */
  subject: string;
  variant?: ButtonProps["variant"];
}

/** Labelled pill that asks for a second click before a destructive action. */
export function ConfirmButton({
  disabled = false,
  glyph,
  label,
  onConfirm,
  subject,
  variant = "ghost",
}: ConfirmButtonProps) {
  const { isAwaitingConfirmation, isRunning, runOnSecondClick } =
    useSecondClickConfirmation();
  const name = `${label} ${subject}`;
  return (
    <Button
      aria-label={
        isAwaitingConfirmation ? `${name}: click again to confirm` : name
      }
      disabled={disabled || isRunning}
      onClick={() => runOnSecondClick(onConfirm)}
      size="md"
      tone={isAwaitingConfirmation ? "danger" : "neutral"}
      variant={variant}
    >
      <DotIcon name={glyph} size={15} />
      {isAwaitingConfirmation ? "Sure?" : label}
    </Button>
  );
}
