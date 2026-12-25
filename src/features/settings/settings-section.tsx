import { cn } from "@ctrl-ui/react/lib/cn";
import { FieldGroup } from "@ctrl-ui/react/ui/field";
import { type ReactNode, useId } from "react";
import { PULL_TRAILING_GHOST } from "@/features/settings/setting-row";

interface SettingsSectionProps {
  /** Control on the right of the heading, e.g. the switch that turns the whole section on. */
  action?: ReactNode;
  /** Setting rows; omit for a heading-only section followed by custom content. */
  children?: ReactNode;
  className?: string;
  description?: string;
  /** "h3" for sections under a page's own heading, e.g. a meeting's Summary. */
  headingLevel?: "h2" | "h3";
  title: string;
}

export function SettingsSection({
  title,
  description,
  action,
  children,
  className,
  headingLevel: Heading = "h2",
}: SettingsSectionProps) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className={cn("flex flex-col gap-3", className)}
    >
      <div className={cn("flex items-center gap-3 px-6", PULL_TRAILING_GHOST)}>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <Heading className="type-section-title text-e-fg-1" id={headingId}>
            {title}
          </Heading>
          {description ? (
            <p className="type-section-desc text-e-fg-3">{description}</p>
          ) : null}
        </div>
        {action}
      </div>
      {children ? (
        <div className="settings-panel [--muted-foreground:var(--e-fg-3)]">
          <FieldGroup variant="card">{children}</FieldGroup>
        </div>
      ) : null}
    </section>
  );
}
