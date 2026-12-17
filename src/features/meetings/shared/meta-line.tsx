import { Fragment } from "react";

interface MetaLineProps {
  /** Brighter first fact, e.g. the start time. */
  lead: string;
  parts: readonly (string | null)[];
}

/** "9:48 AM · 14 min · 3 speakers" under a meeting title. */
export const MetaLine = ({ lead, parts }: MetaLineProps) => (
  <span className="flex flex-wrap items-center gap-1.5 text-[12px]">
    <span className="font-medium text-e-fg-2">{lead}</span>
    {parts
      .filter((part): part is string => part !== null)
      .map((part) => (
        <Fragment key={part}>
          <span aria-hidden="true" className="text-e-fg-4">
            ·
          </span>
          <span className="text-e-fg-3">{part}</span>
        </Fragment>
      ))}
  </span>
);
