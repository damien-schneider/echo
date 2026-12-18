import { cn } from "@ctrl-ui/react/lib/cn";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "@ctrl-ui/react/ui/field";
import type { ReactNode } from "react";
import { useHasChanged } from "@/hooks/use-has-changed";

/** Pulls a trailing ghost text button out by its padding, so its label ends where filled controls do. */
export const PULL_TRAILING_GHOST =
  "[&>[data-variant=ghost]:not([data-icon-only]):last-child]:-mr-(--cui-button-padding-inline)";

interface SettingRowProps {
  children: ReactNode;
  description?: string;
  disabled?: boolean;
  layout?: "horizontal" | "stacked";
  title: string;
}

export function SettingRow({
  title,
  description,
  children,
  layout = "horizontal",
  disabled = false,
}: SettingRowProps) {
  const fades = useHasChanged(description);
  return (
    <Field
      disabled={disabled}
      orientation={layout === "stacked" ? "vertical" : "responsive"}
    >
      {description ? (
        <FieldContent>
          <FieldLabel>{title}</FieldLabel>
          {/* Keyed: a changed description (a pending confirm) fades in rather than snapping. */}
          <FieldDescription
            className={cn(fades && "e-fade-in")}
            key={description}
          >
            {description}
          </FieldDescription>
        </FieldContent>
      ) : (
        <FieldLabel>{title}</FieldLabel>
      )}
      <div
        className={cn(
          "min-w-0 max-w-full shrink-0",
          layout === "stacked" ? "w-full" : PULL_TRAILING_GHOST
        )}
      >
        {children}
      </div>
    </Field>
  );
}

/** Aligned with SettingRow text (skin.css field padding). */
export const INFO_LIST_CLASS = "flex flex-col px-5 py-1";
export const INFO_ROW_CLASS = "px-1 py-[13px]";

interface InfoListProps {
  children: ReactNode;
  className?: string;
  label?: string;
  ordered?: boolean;
}

export function InfoList({
  children,
  className,
  label,
  ordered = false,
}: InfoListProps) {
  const List = ordered ? "ol" : "ul";
  return (
    <List aria-label={label} className={cn(INFO_LIST_CLASS, className)}>
      {children}
    </List>
  );
}

interface InfoRowProps {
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
        "flex items-center gap-3",
        INFO_ROW_CLASS,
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

export function RowTag({ children }: { children: ReactNode }) {
  return <span className="type-time shrink-0 text-e-fg-3">{children}</span>;
}
