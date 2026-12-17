import { DotIcon } from "@/components/ui/dot-icon";
import type { ComparisonRow } from "@/features/compare/types";

function EchoCell({ row }: { row: ComparisonRow }) {
  if (!row.echoPositive) {
    return (
      <td className="py-4 pr-5 pl-[42px] align-top text-fg-2">{row.echo}</td>
    );
  }
  return (
    <td className="px-5 py-4 align-top font-medium text-fg-1">
      <span className="flex items-start gap-2">
        <DotIcon
          className="mt-[3px] size-3.5 shrink-0 text-lit"
          glyph="check"
          label="Echo advantage"
        />
        <span>{row.echo}</span>
      </span>
    </td>
  );
}

export function ComparisonTable({
  competitor,
  rows,
}: {
  competitor: string;
  rows: readonly ComparisonRow[];
}) {
  return (
    <div className="overflow-x-auto rounded-[32px] bg-surface shadow-card">
      <table className="w-full min-w-[620px] border-collapse text-left text-[14px] leading-[1.5]">
        <thead>
          <tr className="font-medium font-mono text-[11px] text-fg-3 uppercase tracking-[0.6px]">
            <th className="w-[28%] px-7 pt-6 pb-4 font-medium" scope="col">
              Feature
            </th>
            <th
              className="pt-6 pr-5 pb-4 pl-[42px] font-medium text-fg-1"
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
            <tr className="border-edge border-t" key={row.feature}>
              <th
                className="px-7 py-4 align-top font-medium text-fg-1"
                scope="row"
              >
                {row.feature}
              </th>
              <EchoCell row={row} />
              <td className="px-5 py-4 align-top text-fg-3">
                {row.competitor}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
