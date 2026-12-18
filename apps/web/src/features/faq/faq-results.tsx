import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import { DisclosureItem, DisclosureList } from "@/components/ui/disclosure";
import type { FaqEntry } from "@/data/faq";

// Only after the visitor filters: on first load nothing fades in.
const enterClass = "transition-opacity duration-(--e-dur-2) starting:opacity-0";

function EmptyState({
  className,
  onClear,
}: {
  className?: string;
  onClear: () => void;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-4 rounded-[32px] bg-e-surface px-7 py-10 shadow-(--e-card-shadow)",
        className
      )}
    >
      <p className="type-copy font-medium text-e-fg-1 leading-normal">
        No questions match your search.
      </p>
      <Button onClick={onClear} size="md" variant="surface">
        <DotIcon name="close" size={15} />
        Clear search
      </Button>
    </div>
  );
}

interface FaqResultsProps {
  // A category change remounts the list, so its items cross-fade in.
  hasFiltered: boolean;
  listKey: string;
  onClear: () => void;
  results: readonly FaqEntry[];
}

export function FaqResults({
  hasFiltered,
  listKey,
  onClear,
  results,
}: FaqResultsProps) {
  const entering = hasFiltered ? enterClass : undefined;
  if (results.length === 0) {
    return <EmptyState className={entering} onClear={onClear} />;
  }
  return (
    <DisclosureList defaultOpen={["what-is-echo"]} key={listKey}>
      {results.map((entry) => (
        <DisclosureItem
          answer={entry.answer}
          className={entering}
          headingLevel={2}
          key={entry.id}
          question={entry.question}
          value={entry.id}
        />
      ))}
    </DisclosureList>
  );
}
