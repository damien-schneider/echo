import { cn } from "@ctrl-ui/react/lib/cn";
import type { ReactNode } from "react";
import { DotHeading } from "@/components/ui/section-heading";

interface PageShellProps {
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
  compact?: boolean;
  lead?: ReactNode;
  meta?: string;
  muted?: string;
  title: string;
}

// Subpages share the hero's top offset so the absolute header never overlaps.
export function PageShell({
  actions,
  children,
  className,
  compact = false,
  lead,
  meta,
  muted,
  title,
}: PageShellProps) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-[1440px] px-5 pt-36 sm:px-10 lg:px-40 lg:pt-[196px]",
        className
      )}
    >
      <header className="flex max-w-[760px] flex-col gap-5">
        {meta && <p className="type-eyebrow text-e-fg-3">{meta}</p>}
        <DotHeading
          as="h1"
          muted={muted}
          size={compact ? "page-compact" : "page"}
          title={title}
        />
        {lead && (
          <div className="type-lead max-w-[600px] text-e-fg-2">{lead}</div>
        )}
        {actions && (
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {actions}
          </div>
        )}
      </header>
      {children}
    </div>
  );
}

export function Prose({ children }: { children: ReactNode }) {
  return <div className="mt-16 max-w-[720px] lg:mt-20">{children}</div>;
}
