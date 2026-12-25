import { Children, type ReactNode } from "react";

interface MetaLineProps {
  /** Brighter first fact (app, start time, job status); omitted when unknown. */
  lead?: ReactNode;
  /** Glyphs after the facts (the star of a saved entry). */
  marks?: ReactNode;
  parts: readonly ReactNode[];
}

const isShown = (part: ReactNode) =>
  part !== null && part !== undefined && part !== false && part !== "";

/** Short facts under a title, told apart by their spacing. */
export function MetaLine({ lead, marks, parts }: MetaLineProps) {
  return (
    <span className="type-row-desc flex flex-wrap items-center gap-x-3 text-e-fg-3 tabular-nums">
      {isShown(lead) ? (
        <span className="font-medium text-e-fg-2">{lead}</span>
      ) : null}
      {Children.map(parts.filter(isShown), (part) => (
        <span>{part}</span>
      ))}
      {marks}
    </span>
  );
}
