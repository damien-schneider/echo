import { cn } from "@ctrl-ui/react/lib/cn";
import type { ReactNode } from "react";

interface InlineErrorProps {
  children: ReactNode;
  /** Layout only, e.g. "px-6". */
  className?: string;
  detail?: string;
}

export function InlineError({ children, className, detail }: InlineErrorProps) {
  return (
    <div
      className={cn("e-fade-in flex flex-col gap-1", className)}
      role="alert"
    >
      <p className="type-row-desc text-e-rec-text">{children}</p>
      {detail ? (
        <p className="type-key break-words text-e-fg-3">{detail}</p>
      ) : null}
    </div>
  );
}
