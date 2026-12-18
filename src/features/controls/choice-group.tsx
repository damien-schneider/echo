import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ChoiceGroupProps<T extends string> {
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  /** Accessible name of the group. */
  label: string;
  onChange: (value: T) => void;
  value: T;
}

/** One-of-many pick whose options are whole rows or tiles; arrow keys move the pick. */
export function ChoiceGroup<T extends string>({
  children,
  className,
  disabled = false,
  label,
  onChange,
  value,
}: ChoiceGroupProps<T>) {
  return (
    <RadioGroup<T>
      aria-label={label}
      className={className}
      disabled={disabled}
      onValueChange={onChange}
      value={value}
    >
      {children}
    </RadioGroup>
  );
}

interface ChoiceItemProps {
  children: ReactNode;
  className?: string;
  /** Accessible name, when the visible content reads differently. */
  label?: string;
  value: string;
}

/** One option of a ChoiceGroup; draws only the focus ring, the content shows the pick. */
export function ChoiceItem({
  children,
  className,
  label,
  value,
}: ChoiceItemProps) {
  return (
    <Radio.Root
      aria-label={label}
      className={cn(
        "focus-ring cursor-pointer data-disabled:cursor-default",
        className
      )}
      render={<div />}
      value={value}
    >
      {children}
    </Radio.Root>
  );
}
