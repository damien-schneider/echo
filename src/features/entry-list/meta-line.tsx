import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface MetaLineProps {
  /** Brighter first fact (app, start time, job status); omitted when unknown. */
  lead?: ReactNode;
  /** Glyphs after the facts, with no dot before them (the star of a saved entry). */
  marks?: ReactNode;
  parts: readonly ReactNode[];
  /** "caption": one mono run, as under a meeting's title. */
  variant?: "row" | "caption";
}

const isShown = (part: ReactNode) =>
  part !== null && part !== undefined && part !== false && part !== "";

/** "Slack · 10:24 AM", "9:48 AM · 14 min · 3 speakers": the facts under a list entry. */
export function MetaLine({
  lead,
  marks,
  parts,
  variant = "row",
}: MetaLineProps) {
  const caption = variant === "caption";
  const facts = [
    ...(isShown(lead) ? [{ key: "lead", lead: true, node: lead }] : []),
    ...parts
      .filter(isShown)
      .map((node, index) => ({ key: `part-${index}`, lead: false, node })),
  ];
  return (
    <span
      className={cn(
        "flex flex-wrap items-center gap-1.5",
        caption ? "font-mono text-[11px] text-e-fg-3" : "text-[12px]"
      )}
    >
      {facts.map((fact, index) => (
        <Fragment key={fact.key}>
          {index > 0 ? (
            <span aria-hidden="true" className="text-e-fg-4">
              ·
            </span>
          ) : null}
          <span
            className={cn(
              !caption && fact.lead && "font-medium text-e-fg-2",
              !(caption || fact.lead) && "text-e-fg-3"
            )}
          >
            {fact.node}
          </span>
        </Fragment>
      ))}
      {marks}
    </span>
  );
}
