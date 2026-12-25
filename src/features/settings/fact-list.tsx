import type { ReactNode } from "react";

export interface Fact {
  name: string;
  value: ReactNode;
}

interface FactListProps {
  facts: readonly Fact[];
  label: string;
}

/** Short facts side by side, each named above its value. */
export function FactList({ facts, label }: FactListProps) {
  return (
    <dl aria-label={label} className="flex flex-wrap gap-x-10 gap-y-4 px-6">
      {facts.map(({ name, value }) => (
        <div className="flex min-w-0 flex-col gap-1" key={name}>
          <dt className="type-row-desc text-e-fg-3">{name}</dt>
          <dd className="truncate font-medium text-[13px] text-e-fg-1">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
