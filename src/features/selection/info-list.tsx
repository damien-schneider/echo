import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface InfoListProps {
  children: ReactNode;
  className?: string;
  label: string;
}

/** Panel of rows under a section heading, aligned with SettingRow text. */
export function InfoList({ children, className, label }: InfoListProps) {
  return (
    <ul
      aria-label={label}
      className={cn("settings-panel flex flex-col", className)}
    >
      {children}
    </ul>
  );
}

interface InfoRowProps {
  /** Right-hand meta: keycaps, a tag, a switch. */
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
        "flex items-center gap-3 px-2.5 py-[13px]",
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

/** Short word on the right of a row, naming where the feature lives. */
export function RowTag({ children }: { children: ReactNode }) {
  return <span className="type-row-desc shrink-0 text-e-fg-3">{children}</span>;
}
