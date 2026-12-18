import { cn } from "@ctrl-ui/react/lib/cn";
import { type ReactNode, useId } from "react";

interface DaySectionProps {
  action?: ReactNode;
  children: ReactNode;
  /** Anchor the week strip scrolls to. */
  id?: string;
  title: string;
}

export function DaySection({ action, children, id, title }: DaySectionProps) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className="flex scroll-mt-4 flex-col gap-3"
      id={id}
    >
      <div
        className={cn(
          "flex items-center gap-2 px-6",
          action ? "min-h-9" : undefined
        )}
      >
        <h2 className="type-group-title flex-1 text-e-fg-1" id={headingId}>
          {title}
        </h2>
        {action}
      </div>
      <ul className="flex flex-col">{children}</ul>
    </section>
  );
}
