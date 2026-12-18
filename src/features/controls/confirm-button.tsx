import { cn } from "@ctrl-ui/react/lib/cn";
import { Button, type ButtonProps } from "@ctrl-ui/react/ui/button";
import type { DotGlyphName } from "@echo/ui/dot-glyphs";
import { DotIcon } from "@echo/ui/dot-icon";
import { IconAction } from "@/features/controls/icon-action";
import { useSecondClickConfirmation } from "@/hooks/use-second-click-confirmation";
import { clickAgainTo } from "@/lib/copy";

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

/** The shown label opens to its width while the other closes, so the pill grows smoothly. */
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

type ConfirmActionOptions = Pick<
  ConfirmButtonProps,
  "confirmLabel" | "label" | "onConfirm" | "subject"
>;

const useConfirmAction = ({
  confirmLabel,
  label,
  onConfirm,
  subject,
}: ConfirmActionOptions) => {
  const { isAwaitingConfirmation, isRunning, runOnSecondClick } =
    useSecondClickConfirmation();
  const name = subject ? `${label} ${subject}` : label;
  return {
    ariaLabel: isAwaitingConfirmation
      ? `${name}: click again to confirm`
      : name,
    confirm: () => {
      runOnSecondClick(onConfirm).catch(() => undefined);
    },
    isAwaitingConfirmation,
    isRunning,
    name,
    prompt: confirmLabel ?? clickAgainTo(label),
  };
};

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
  const action = useConfirmAction({ confirmLabel, label, onConfirm, subject });
  const isAwaiting = action.isAwaitingConfirmation;
  if (iconOnly) {
    return (
      <IconAction
        busy={action.isRunning}
        disabled={disabled}
        glyph={isAwaiting ? "check" : glyph}
        label={action.ariaLabel}
        onClick={action.confirm}
        pinTooltip={isAwaiting}
        size={size}
        tone={isAwaiting ? "danger" : "neutral"}
        tooltip={isAwaiting ? action.prompt : action.name}
        variant={variant}
      />
    );
  }
  return (
    <Button
      aria-label={action.ariaLabel}
      disabled={disabled || action.isRunning}
      onClick={action.confirm}
      size={size}
      tone={isAwaiting ? "danger" : "neutral"}
      variant={variant}
    >
      <DotIcon
        className={cn(action.isRunning && "animate-pulse")}
        name={glyph}
      />
      {/* w-max: absolute parents (Storage, Advanced) would otherwise squeeze the growing label */}
      <span className="flex w-max">
        <SwapText shown={!isAwaiting} text={label} />
        <SwapText shown={isAwaiting} text={action.prompt} />
      </span>
    </Button>
  );
}
