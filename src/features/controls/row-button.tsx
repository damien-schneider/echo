import { cn } from "@ctrl-ui/react/lib/cn";
import type { ComponentProps } from "react";

export function RowButton({
  className,
  ...props
}: Omit<ComponentProps<"button">, "type">) {
  return (
    <button
      className={cn(
        "focus-ring cursor-pointer text-left disabled:cursor-default",
        className
      )}
      type="button"
      {...props}
    />
  );
}
