import { cn } from "@ctrl-ui/react/lib/cn";
import { DotIcon } from "@echo/ui/dot-icon";
import type { ComparisonRow } from "@/features/compare/types";

// Echo's wins get a check; the 22 px indent keeps every Echo value on one edge.
function EchoValue({ row }: { row: ComparisonRow }) {
  if (!row.echoPositive) {
    return <span className="block pl-[22px] text-e-fg-2">{row.echo}</span>;
  }
  return (
    <span className="flex items-start gap-2 font-medium text-e-fg-1">
      <DotIcon
        className="mt-[3px] shrink-0 text-e-lit"
        label="Echo advantage"
        name="check"
        size={14}
      />
      <span>{row.echo}</span>
    </span>
  );
}

interface ComparisonTableProps {
  competitor: string;
  rows: readonly ComparisonRow[];
}

// Phones get one stacked row per feature, so both apps stay readable without sideways scrolling.
function StackedRows({ competitor, rows }: ComparisonTableProps) {
  return (
    <dl className="type-body-sm flex flex-col sm:hidden">
      {rows.map((row) => (
        <div
          className="flex flex-col gap-2 border-e-edge border-t px-6 py-4 first:border-t-0 first:pt-6 last:pb-6"
          key={row.feature}
        >
          <dt className="font-medium text-e-fg-1">{row.feature}</dt>
          <dd className="flex flex-col gap-0.5">
            <span className="type-eyebrow text-e-fg-3">Echo</span>
            <EchoValue row={row} />
          </dd>
          <dd className="flex flex-col gap-0.5">
            <span className="type-eyebrow text-e-fg-3">{competitor}</span>
            <span className="pl-[22px] text-e-fg-3">{row.competitor}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

const cellClass = "px-5 py-4 align-top";

export function ComparisonTable({ competitor, rows }: ComparisonTableProps) {
  return (
    <div className="rounded-[32px] bg-e-surface shadow-(--e-card-shadow)">
      <StackedRows competitor={competitor} rows={rows} />
      <table className="type-body-sm hidden w-full border-collapse text-left sm:table">
        <thead>
          <tr className="type-eyebrow text-e-fg-3">
            <th className="w-[28%] px-7 pt-6 pb-4 font-medium" scope="col">
              Feature
            </th>
            <th
              className="pt-6 pr-5 pb-4 pl-[42px] font-medium text-e-fg-1"
              scope="col"
            >
              Echo
            </th>
            <th className="px-5 pt-6 pb-4 font-medium" scope="col">
              {competitor}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr className="border-e-edge border-t" key={row.feature}>
              <th
                className={cn(cellClass, "px-7 font-medium text-e-fg-1")}
                scope="row"
              >
                {row.feature}
              </th>
              <td className={cellClass}>
                <EchoValue row={row} />
              </td>
              <td className={cn(cellClass, "text-e-fg-3")}>{row.competitor}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
