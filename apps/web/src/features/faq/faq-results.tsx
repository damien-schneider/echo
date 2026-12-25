import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import { DisclosureItem, DisclosureList } from "@/components/ui/disclosure";
import { Reveal } from "@/components/ui/reveal";
import { type FaqFilter, faqEntries, matchesFaqFilter } from "@/data/faq";

function EmptyState({ onClear }: { onClear: () => void }) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-[32px] bg-e-surface px-7 py-10 shadow-(--e-card-shadow)">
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
  filter: FaqFilter;
  onClear: () => void;
}

// Every question stays mounted; a filter folds rows away, so the page below glides instead of jumping.
export function FaqResults({ filter, onClear }: FaqResultsProps) {
  const hasResults = faqEntries.some((entry) =>
    matchesFaqFilter(entry, filter)
  );
  return (
    <div className="-mb-2">
      <Reveal isShown={!hasResults}>
        <div className="pb-2">
          <EmptyState onClear={onClear} />
        </div>
      </Reveal>
      <DisclosureList className="gap-0" defaultOpen={["what-is-echo"]}>
        {faqEntries.map((entry) => (
          <Reveal isShown={matchesFaqFilter(entry, filter)} key={entry.id}>
            <div className="pb-2">
              <DisclosureItem
                answer={entry.answer}
                headingLevel={2}
                question={entry.question}
                value={entry.id}
              />
            </div>
          </Reveal>
        ))}
      </DisclosureList>
    </div>
  );
}
