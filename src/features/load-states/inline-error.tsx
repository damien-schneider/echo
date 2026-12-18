import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface InlineErrorProps {
  children: ReactNode;
  /** Layout only, e.g. "px-6". */
  className?: string;
  /** The backend's reason, muted under the message. */
  detail?: string;
}

/** A failure said in a row or under a field: red, announced at once. */
export function InlineError({ children, className, detail }: InlineErrorProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1 starting:opacity-0 transition-opacity duration-(--e-dur-2) ease-(--e-ease-out)",
        className
      )}
      role="alert"
    >
      <p className="type-row-desc text-e-rec-text">{children}</p>
      {detail ? (
        <p className="break-words font-mono text-[10.5px] text-e-fg-3">
          {detail}
        </p>
      ) : null}
    </div>
  );
}
