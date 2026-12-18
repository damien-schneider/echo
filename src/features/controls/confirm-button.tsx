import { Button, type ButtonProps } from "@ctrl-ui/react/ui/button";
import type { DotGlyphName } from "@/components/ui/dot-glyphs";
import { DotIcon } from "@/components/ui/dot-icon";
import { IconAction } from "@/features/controls/icon-action";
import { useSecondClickConfirmation } from "@/hooks/use-second-click-confirmation";
import { clickAgainTo } from "@/lib/copy";
import { cn } from "@/lib/utils";

interface ConfirmButtonProps {
  /** Defaults to "Click again to <the label's verb>". */
  confirmLabel?: string;
  disabled?: boolean;
  glyph?: DotGlyphName;
  iconOnly?: boolean;
  label: string;
  onConfirm: () => Promise<void>;
  size?: Extract<ButtonProps["size"], "md" | "sm">;
  /** What the button acts on, for its accessible name ("Remove Small"). */
  subject?: string;
  variant?: ButtonProps["variant"];
}

const OPENS =
  "grid transition-[grid-template-columns,opacity] duration-(--e-dur-3) ease-(--e-ease-out)";

/** One of two labels; the shown one opens to its width while the other closes, so the pill grows smoothly. */
const SwapText = ({ shown, text }: { shown: boolean; text: string }) => (
  <span
    aria-hidden="true"
    className={cn(
      OPENS,
      shown ? "grid-cols-[1fr]" : "grid-cols-[0fr] opacity-0"
    )}
  >
    <span className="min-w-0 overflow-hidden whitespace-nowrap">{text}</span>
  </span>
);

/** Pill or icon button that asks for a second click before a destructive action. */
export function ConfirmButton({
  confirmLabel,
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
  const prompt = confirmLabel ?? clickAgainTo(label);
  const name = subject ? `${label} ${subject}` : label;
  const ariaLabel = isAwaitingConfirmation
    ? `${name}: click again to confirm`
    : name;
  const confirm = () => {
    runOnSecondClick(onConfirm).catch(() => undefined);
  };
  if (iconOnly) {
    return (
      <IconAction
        busy={isRunning}
        disabled={disabled}
        glyph={isAwaitingConfirmation ? "check" : glyph}
        label={ariaLabel}
        onClick={confirm}
        pinTooltip={isAwaitingConfirmation}
        size={size}
        tone={isAwaitingConfirmation ? "danger" : "neutral"}
        tooltip={isAwaitingConfirmation ? prompt : name}
        variant={variant}
      />
    );
  }
  return (
    <Button
      aria-label={ariaLabel}
      disabled={disabled || isRunning}
      onClick={confirm}
      size={size}
      tone={isAwaitingConfirmation ? "danger" : "neutral"}
      variant={variant}
    >
      <DotIcon className={cn(isRunning && "animate-pulse")} name={glyph} />
      {/* w-max: absolute parents (Storage, Advanced) would otherwise squeeze the growing label */}
      <span className="flex w-max">
        <SwapText shown={!isAwaitingConfirmation} text={label} />
        <SwapText shown={isAwaitingConfirmation} text={prompt} />
      </span>
    </Button>
  );
}
