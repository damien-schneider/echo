import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** An area of text that acts as one button (a day, a transcript line, a title); pill actions use Button. */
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
