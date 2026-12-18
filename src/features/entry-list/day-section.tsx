import { type ReactNode, useId } from "react";
import { cn } from "@/lib/utils";

interface DaySectionProps {
  /** Control on the right of the heading, e.g. "Clear finished". */
  action?: ReactNode;
  /** List rows. */
  children: ReactNode;
  /** Anchor the week strip scrolls to. */
  id?: string;
  title: string;
}

/** "Today", "Yesterday"…: a heading over the entries of one day. */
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
        <h2
          className="type-row-label flex-1 font-semibold text-e-fg-1"
          id={headingId}
        >
          {title}
        </h2>
        {action}
      </div>
      <ul className="flex flex-col">{children}</ul>
    </section>
  );
}
