import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface InfoListProps {
  children: ReactNode;
  className?: string;
  label: string;
}

/** Borderless list of rows under a section heading, aligned with SettingRow text. */
export function InfoList({ children, className, label }: InfoListProps) {
  return (
    <ul aria-label={label} className={cn("flex flex-col px-5 py-1", className)}>
      {children}
    </ul>
  );
}

interface InfoRowProps {
  /** Right-hand meta: keycaps, a mono tag, a switch. */
  children?: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  title: ReactNode;
}

export function InfoRow({
  children,
  description,
  disabled = false,
  title,
}: InfoRowProps) {
  return (
    <li
      className={cn(
        "flex items-center gap-3 px-1 py-[13px]",
        disabled && "opacity-50"
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <span className="type-row-label text-e-fg-1">{title}</span>
        {description ? (
          <span className="type-row-desc text-e-fg-3">{description}</span>
        ) : null}
      </div>
      {children}
    </li>
  );
}

/** Geist Mono tag on the right of a row ("Open app", "Meetings"). */
export function RowTag({ children }: { children: ReactNode }) {
  return (
    <span className="shrink-0 font-mono text-[11px] text-e-fg-3">
      {children}
    </span>
  );
}
