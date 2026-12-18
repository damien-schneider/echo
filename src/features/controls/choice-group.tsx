import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { cn } from "@ctrl-ui/react/lib/cn";
import type { ReactNode } from "react";

interface ChoiceGroupProps<T extends string> {
  children: ReactNode;
  className?: string;
  disabled?: boolean;
  label: string;
  onChange: (value: T) => void;
  value: T;
}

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
  label?: string;
  value: string;
}

/** Draws only the focus ring; the content shows the pick. */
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
