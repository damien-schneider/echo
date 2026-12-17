import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
} from "@ctrl-ui/react/ui/field";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SettingRowProps {
  children: ReactNode;
  description?: string;
  disabled?: boolean;
  layout?: "horizontal" | "stacked";
  title: string;
}

/** Label + description on the left, control on the right (or below when stacked). */
export function SettingRow({
  title,
  description,
  children,
  layout = "horizontal",
  disabled = false,
}: SettingRowProps) {
  return (
    <Field
      disabled={disabled}
      orientation={layout === "stacked" ? "vertical" : "responsive"}
    >
      {description ? (
        <FieldContent>
          <FieldLabel>{title}</FieldLabel>
          <FieldDescription>{description}</FieldDescription>
        </FieldContent>
      ) : (
        <FieldLabel>{title}</FieldLabel>
      )}
      <div
        className={cn(
          "min-w-0 max-w-full shrink-0",
          layout === "stacked" && "w-full"
        )}
      >
        {children}
      </div>
    </Field>
  );
}
