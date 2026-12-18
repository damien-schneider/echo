import { cn } from "@ctrl-ui/react/lib/cn";
import type { ReactNode } from "react";
import { MonoLabel } from "@/features/settings/mono-label";

interface StatFigureProps {
  align?: "start" | "end";
  caption: ReactNode;
  className?: string;
  unit?: string;
  value: ReactNode;
}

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
          <span className="type-row-desc text-e-fg-2 leading-[1.6]">
            {unit}
          </span>
        ) : null}
      </p>
      <MonoLabel size="sm" tone="lit">
        {caption}
      </MonoLabel>
    </div>
  );
}
