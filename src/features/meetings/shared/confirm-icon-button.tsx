import { Button } from "@ctrl-ui/react/ui/button";
import type { DotGlyphName } from "@/components/ui/dot-glyphs";
import { DotIcon } from "@/components/ui/dot-icon";
import { useSecondClickConfirmation } from "@/hooks/use-second-click-confirmation";

interface ConfirmIconButtonProps {
  disabled?: boolean;
  glyph?: DotGlyphName;
  label: string;
  onConfirm: () => Promise<void>;
}

/** Ghost icon button that acts on the second click, e.g. delete a model or a meeting. */
export const ConfirmIconButton = ({
  disabled = false,
  glyph = "trash",
  label,
  onConfirm,
}: ConfirmIconButtonProps) => {
  const { isAwaitingConfirmation, isRunning, runOnSecondClick } =
    useSecondClickConfirmation();
  return (
    <Button
      aria-label={
        isAwaitingConfirmation ? `${label}: click again to confirm` : label
      }
      disabled={disabled || isRunning}
      iconOnly
      onClick={() => {
        runOnSecondClick(onConfirm).catch(() => undefined);
      }}
      size="md"
      title={isAwaitingConfirmation ? "Click again to confirm" : label}
      tone={isAwaitingConfirmation ? "danger" : "neutral"}
      variant="ghost"
    >
      <DotIcon name={isAwaitingConfirmation ? "check" : glyph} />
    </Button>
  );
};
