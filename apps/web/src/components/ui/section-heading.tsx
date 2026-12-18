import { cn } from "@ctrl-ui/react/lib/cn";
import type { ReactNode } from "react";

const HEADING_SIZES = {
  page: "type-hero",
  "page-compact": "type-headline-lg",
  section: "type-headline",
} as const;

interface DotHeadingProps {
  as?: "h1" | "h2";
  className?: string;
  id?: string;
  muted?: string;
  size?: keyof typeof HEADING_SIZES;
  title: string;
}

export function DotHeading({
  as: Heading = "h2",
  className,
  id,
  muted,
  size = "section",
  title,
}: DotHeadingProps) {
  return (
    <Heading
      className={cn(HEADING_SIZES[size], "text-e-fg-1", className)}
      id={id}
    >
      <span className="block">{title}</span>
      {muted && <span className="block text-e-fg-3">{muted}</span>}
    </Heading>
  );
}

interface SectionHeadProps {
  children?: ReactNode;
  id: string;
  lead?: string;
  muted?: string;
  title: string;
}

export function SectionHead({
  children,
  id,
  lead,
  muted,
  title,
}: SectionHeadProps) {
  return (
    <div className="flex flex-col gap-5">
      <DotHeading id={id} muted={muted} title={title} />
      {lead && <p className="type-copy max-w-[560px] text-e-fg-2">{lead}</p>}
      {children}
    </div>
  );
}

// One column for every page: the same gutters at every breakpoint, so all blocks share one left edge.
export const siteColumnClass =
  "mx-auto w-full max-w-[1440px] px-5 sm:px-10 lg:px-20 xl:px-40";

// Every page's first heading starts at the same height under the absolute header.
export const pageTopClass = "pt-32 sm:pt-40 lg:pt-[196px]";

// In-page navigation moves focus to the section it scrolls to (tabIndex -1); the section itself shows no ring.
export const sectionTargetClass = "outline-none";

export function SiteSection({
  children,
  className,
  id,
  labelledBy,
}: {
  children: ReactNode;
  className?: string;
  id?: string;
  labelledBy: string;
}) {
  return (
    <section
      aria-labelledby={labelledBy}
      className={cn(
        siteColumnClass,
        sectionTargetClass,
        "pt-24 lg:pt-40",
        className
      )}
      id={id}
      tabIndex={-1}
    >
      {children}
    </section>
  );
}
