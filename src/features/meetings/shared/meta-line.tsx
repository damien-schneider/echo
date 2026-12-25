interface MetaLineProps {
  /** Brighter first fact, e.g. the start time. */
  lead: string;
  parts: readonly (string | null)[];
}

/** When, how long, how many people: short facts under a meeting title. */
export const MetaLine = ({ lead, parts }: MetaLineProps) => (
  <span className="flex flex-wrap items-center gap-x-3 text-[12px]">
    <span className="font-medium text-e-fg-2">{lead}</span>
    {parts
      .filter((part) => part !== null)
      .map((part) => (
        <span className="text-e-fg-3 tabular-nums" key={part}>
          {part}
        </span>
      ))}
  </span>
);
