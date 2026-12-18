import { cn } from "@ctrl-ui/react/lib/cn";
import type { ReactNode } from "react";

const SIZE_CLASSES = {
  sm: "h-[18px] min-w-[18px] rounded-[4px] px-[5px] text-[10px]",
  md: "h-6 min-w-6 rounded-[6px] px-2 text-[12px]",
  lg: "h-[34px] min-w-[34px] rounded-[10px] px-[11px] text-[13px]",
} as const;

const COMBO_GAPS = { sm: "gap-[3px]", md: "gap-1", lg: "gap-1.5" } as const;

const STATE_CLASSES = {
  idle: "border border-e-edge bg-linear-to-b from-e-surface-top to-e-surface-hi font-medium text-e-fg-1 shadow-(--e-key-shadow)",
  lit: "border border-e-edge bg-linear-to-b from-e-lit to-e-lit-low font-semibold text-e-on-lit shadow-[inset_0_-1px_0_var(--e-inset-1),0_0_10px_var(--e-glow-2),0_0_32px_var(--e-glow-1)]",
  ghost: "border border-e-edge font-medium text-e-fg-1",
} as const;

export type KeyCapSize = keyof typeof SIZE_CLASSES;
export type KeyCapState = keyof typeof STATE_CLASSES;

/** Stable React keys for caps that can repeat (⇧ ⇧). */
export const withKeyIds = (labels: readonly string[]) =>
  labels.map((label, position) => ({
    id: `${label}-${labels.slice(0, position).filter((seen) => seen === label).length}`,
    label,
  }));

interface KeyCapProps {
  children: ReactNode;
  className?: string;
  size?: KeyCapSize;
  state?: KeyCapState;
}

/** One keycap (L Key): idle, lit while held, or ghost as a hint. */
export function KeyCap({
  children,
  size = "md",
  state = "idle",
  className,
}: KeyCapProps) {
  return (
    <kbd
      className={cn(
        // Registered gradient stops interpolate, so idle to lit cross-fades instead of snapping.
        "inline-flex items-center justify-center font-sans transition-[--tw-gradient-from,--tw-gradient-to,color,box-shadow] duration-(--e-dur-1) ease-(--e-ease-out)",
        SIZE_CLASSES[size],
        STATE_CLASSES[state],
        className
      )}
    >
      {children}
    </kbd>
  );
}

interface KeyComboProps {
  className?: string;
  /** Key labels in press order, e.g. ["⌥", "Space"]. */
  keys: readonly string[];
  size?: KeyCapSize;
  state?: KeyCapState;
}

/** A row of keycaps for one shortcut (⌥ Space). */
export function KeyCombo({
  keys,
  size = "md",
  state = "idle",
  className,
}: KeyComboProps) {
  return (
    <kbd
      className={cn("inline-flex items-center", COMBO_GAPS[size], className)}
    >
      {withKeyIds(keys).map(({ id, label }) => (
        <KeyCap key={id} size={size} state={state}>
          {label}
        </KeyCap>
      ))}
    </kbd>
  );
}
