import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface StatFigureProps {
  align?: "start" | "end";
  caption: ReactNode;
  className?: string;
  unit?: string;
  value: ReactNode;
}

/** Big Doto number with its unit, and what it counts underneath. */
export function StatFigure({
  value,
  unit,
  caption,
  align = "start",
  className,
}: StatFigureProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-0.5",
        align === "end" ? "items-end" : "items-start",
        className
      )}
    >
      <p className="flex items-end gap-[3px]">
        <span className="type-stat text-e-fg-1">{value}</span>
        {unit ? (
          <span className="text-[12px] text-e-fg-2 leading-[1.6]">{unit}</span>
        ) : null}
      </p>
      <span className="type-row-desc text-e-fg-2">{caption}</span>
    </div>
  );
}
