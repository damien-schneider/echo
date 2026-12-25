import { cn } from "@ctrl-ui/react/lib/cn";
import type { ComponentProps } from "react";

export const GlassWindow = ({ className, ...props }: ComponentProps<"div">) => (
  <div
    className={cn(
      "relative flex h-screen flex-col bg-e-window text-e-fg-1",
      className
    )}
    {...props}
  />
);
