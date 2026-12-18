import { cn } from "@ctrl-ui/react/lib/cn";
import type { ReactNode } from "react";
import {
  DotHeading,
  pageTopClass,
  siteColumnClass,
} from "@/components/ui/section-heading";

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
    <div className={cn(siteColumnClass, pageTopClass, className)}>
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
