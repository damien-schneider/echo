import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageShell } from "@/components/site/page-shell";
import { DisclosureItem, DisclosureList } from "@/components/ui/disclosure";
import { DotIcon } from "@/components/ui/dot-icon";
import { LumenButton } from "@/components/ui/lumen-button";
import {
  type FaqEntry,
  type FaqFilter,
  faqCategories,
  faqEntries,
  faqPageSchema,
  filterFaqEntries,
} from "@/data/faq";
import { cn } from "@/lib/cn";
import { githubIssuesUrl } from "@/lib/site-links";

const description =
  "Answers about Echo: privacy, the computers it runs on, models and disk space, shortcuts and troubleshooting.";

export const Route = createFileRoute("/faq")({
  component: FaqPage,
  head: () => ({
    meta: [
      { title: "FAQ — Echo" },
      { content: description, name: "description" },
      { content: "FAQ — Echo", property: "og:title" },
      { content: description, property: "og:description" },
    ],
    scripts: [
      { children: faqPageSchema(faqEntries), type: "application/ld+json" },
    ],
  }),
});

const filterOptions = [{ id: "all", label: "All" }, ...faqCategories] as const;

function CategoryFilter({
  active,
  onChange,
}: {
  active: FaqFilter["category"];
  onChange: (category: FaqFilter["category"]) => void;
}) {
  return (
    <fieldset className="flex w-fit max-w-full flex-wrap gap-1 rounded-[22px] bg-bg-deep p-1 shadow-well">
      <legend className="sr-only">Category</legend>
      {filterOptions.map((option) => (
        <button
          aria-pressed={active === option.id}
          className={cn(
            "h-9 cursor-pointer rounded-[18px] px-4 font-medium text-[14px] text-fg-2 transition-colors hover:text-fg-1",
            active === option.id &&
              "bg-linear-to-b from-thumb-hi to-thumb text-fg-1 shadow-thumb"
          )}
          key={option.id}
          onClick={() => onChange(option.id)}
          type="button"
        >
          {option.label}
        </button>
      ))}
    </fieldset>
  );
}

function SearchField({
  onChange,
  value,
}: {
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <label className="flex h-11 w-full max-w-[360px] items-center gap-2.5 rounded-full bg-bg-deep px-4 text-fg-3 shadow-well focus-within:outline-2 focus-within:outline-fg-1 focus-within:outline-offset-3">
      <DotIcon className="size-4 shrink-0" glyph="search" />
      <span className="sr-only">Search questions</span>
      <input
        className="h-full w-full bg-transparent text-[15px] text-fg-1 outline-none placeholder:text-fg-3"
        onChange={(event) => onChange(event.target.value)}
        placeholder="Search questions"
        type="search"
        value={value}
      />
    </label>
  );
}

function EmptyState({ onClear }: { onClear: () => void }) {
  return (
    <div className="flex flex-col items-start gap-4 rounded-[32px] bg-surface px-7 py-10 shadow-card">
      <p className="font-medium text-[16px] text-fg-1">
        No questions match your search.
      </p>
      <LumenButton onClick={onClear} tone="raised">
        <DotIcon className="size-[15px]" glyph="close" />
        Clear search
      </LumenButton>
    </div>
  );
}

function FaqResults({
  onClear,
  results,
}: {
  onClear: () => void;
  results: readonly FaqEntry[];
}) {
  if (results.length === 0) {
    return <EmptyState onClear={onClear} />;
  }
  return (
    <DisclosureList defaultOpen={["what-is-echo"]}>
      {results.map((entry) => (
        <DisclosureItem
          answer={entry.answer}
          key={entry.id}
          question={entry.question}
          value={entry.id}
        />
      ))}
    </DisclosureList>
  );
}

function FaqPage() {
  const [filter, setFilter] = useState<FaqFilter>({
    category: "all",
    query: "",
  });
  const results = filterFaqEntries(faqEntries, filter);
  return (
    <PageShell
      lead={
        <p>
          Can’t find what you’re looking for?{" "}
          <a
            className="font-medium text-fg-1 underline decoration-edge-strong underline-offset-4 hover:decoration-fg-1"
            href={githubIssuesUrl}
            rel="noopener noreferrer"
            target="_blank"
          >
            Ask on GitHub
          </a>
          .
        </p>
      }
      meta="FAQ"
      muted="Answers about Echo"
      title="Questions"
    >
      <div className="mt-14 flex max-w-[960px] flex-col gap-8 lg:mt-20">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <SearchField
            onChange={(query) => setFilter({ ...filter, query })}
            value={filter.query}
          />
          <CategoryFilter
            active={filter.category}
            onChange={(category) => setFilter({ ...filter, category })}
          />
        </div>
        <p aria-live="polite" className="sr-only">
          {results.length} questions shown
        </p>
        <FaqResults
          onClear={() => setFilter({ ...filter, query: "" })}
          results={results}
        />
        <p className="text-[15px] text-fg-2">
          Still have a question?{" "}
          <a
            className="font-medium text-fg-1 underline decoration-edge-strong underline-offset-4 hover:decoration-fg-1"
            href={githubIssuesUrl}
            rel="noopener noreferrer"
            target="_blank"
          >
            Open an issue on GitHub
          </a>
        </p>
      </div>
    </PageShell>
  );
}
