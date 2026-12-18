import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageShell } from "@/components/site/page-shell";
import { TextLink } from "@/components/ui/typography";
import {
  type FaqFilter,
  faqEntries,
  faqPageSchema,
  filterFaqEntries,
} from "@/data/faq";
import { FaqResults } from "@/features/faq/faq-results";
import { FaqToolbar } from "@/features/faq/faq-toolbar";
import { pageHead } from "@/features/seo/page-head";
import { githubIssuesUrl } from "@/lib/site-links";

export const Route = createFileRoute("/faq")({
  component: FaqPage,
  head: () => ({
    ...pageHead({
      description:
        "Answers about Echo: privacy, the computers it runs on, models and disk space, shortcuts and troubleshooting.",
      path: "/faq",
      title: "FAQ · Echo",
    }),
    scripts: [
      { children: faqPageSchema(faqEntries), type: "application/ld+json" },
    ],
  }),
});

function FaqPage() {
  const [filter, setFilter] = useState<FaqFilter>({
    category: "all",
    query: "",
  });
  const [hasFiltered, setHasFiltered] = useState(false);
  const results = filterFaqEntries(faqEntries, filter);
  const changeFilter = (next: FaqFilter) => {
    setHasFiltered(true);
    setFilter(next);
  };
  return (
    <PageShell
      lead={
        <p>
          Can’t find what you’re looking for?{" "}
          <TextLink href={githubIssuesUrl}>Ask on GitHub</TextLink>.
        </p>
      }
      meta="FAQ"
      muted="Answers about Echo"
      title="Questions"
    >
      <div className="mt-14 flex max-w-[960px] flex-col gap-8 lg:mt-20">
        <FaqToolbar filter={filter} onChange={changeFilter} />
        <p aria-live="polite" className="sr-only">
          {results.length} questions shown
        </p>
        <FaqResults
          hasFiltered={hasFiltered}
          listKey={filter.category}
          onClear={() => changeFilter({ ...filter, query: "" })}
          results={results}
        />
        <p className="type-copy-sm text-e-fg-2">
          Still have a question?{" "}
          <TextLink href={githubIssuesUrl}>Open an issue on GitHub</TextLink>
        </p>
      </div>
    </PageShell>
  );
}
