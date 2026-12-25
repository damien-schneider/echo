import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import { createFileRoute, Link } from "@tanstack/react-router";
import { DownloadCta } from "@/components/site/download-cta";
import { PageShell } from "@/components/site/page-shell";
import { ComparisonGroupSection } from "@/features/compare/comparison-index";
import { comparisonGroups, comparisons } from "@/features/compare/comparisons";
import { pageHead } from "@/features/seo/page-head";

export const Route = createFileRoute("/vs/")({
  component: VsIndexPage,
  head: () =>
    pageHead({
      description: `Compare Echo with ${comparisons.map((comparison) => comparison.competitor).join(", ")}. Free, private, open-source dictation and meeting notes for macOS, Windows and Linux.`,
      path: "/vs",
      title: "Echo vs the alternatives · Echo",
    }),
});

function VsIndexPage() {
  return (
    <PageShell
      actions={
        <ButtonLink
          render={<Link hash="download" to="/" />}
          size="lg"
          variant="solid"
        >
          <DotIcon name="download" />
          Download Echo
        </ButtonLink>
      }
      lead="How Echo compares with popular dictation and meeting apps. Being free, open source and on your computer tends to win on privacy and price."
      meta="Compare"
      muted="The alternatives"
      title="Echo vs"
    >
      <div className="mt-16 flex flex-col gap-20 lg:mt-24">
        {comparisonGroups.map((group) => (
          <ComparisonGroupSection group={group} key={group.id} />
        ))}
      </div>
      <DownloadCta
        className="mt-24 lg:mt-32"
        text="Echo is free, open source and runs on your computer. No account, no cloud, no tracking, no subscription."
        title="The verdict is simple"
      />
    </PageShell>
  );
}
