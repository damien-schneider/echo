import { ButtonLink } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import { Link } from "@tanstack/react-router";
import { DownloadCta } from "@/components/site/download-cta";
import { PageShell } from "@/components/site/page-shell";
import { TextLink } from "@/components/ui/typography";
import { ComparisonTable } from "@/features/compare/comparison-table";
import { defaultCtaText } from "@/features/compare/echo-facts";
import type { Comparison, WinCard } from "@/features/compare/types";
import { githubRepoUrl } from "@/lib/site-links";

const sectionTitleClass =
  "font-dot font-extrabold text-[26px] text-e-fg-1 leading-[1.2] sm:text-[30px]";

function Highlights({ content }: { content: Comparison }) {
  return (
    <div className="mt-14 flex flex-wrap items-center gap-2 lg:mt-16">
      <span className="mr-2 font-medium text-[14px] text-e-fg-2">
        {content.highlightsLabel ?? "Echo wins on:"}
      </span>
      {content.highlights.map((highlight) => (
        <span
          className="flex h-8 items-center gap-1.5 rounded-full bg-e-fill-2 px-3 font-medium text-[13px] text-e-fg-1"
          key={highlight}
        >
          <DotIcon className="text-e-lit" name="check" size={12} />
          {highlight}
        </span>
      ))}
    </div>
  );
}

function WinCards({ cards }: { cards: readonly WinCard[] }) {
  return (
    <ul className="grid gap-4 md:grid-cols-3">
      {cards.map((card, index) => (
        <li
          className="flex flex-col gap-3 rounded-[32px] bg-e-surface p-7 shadow-(--e-card-shadow)"
          key={card.title}
        >
          <span className="font-medium font-mono text-[12px] text-e-fg-3">
            {String(index + 1).padStart(2, "0")}
          </span>
          <h3 className="font-semibold text-[17px] text-e-fg-1 tracking-[-0.2px]">
            {card.title}
          </h3>
          <p className="text-[14px] text-e-fg-2 leading-[1.6]">
            {card.description}
          </p>
        </li>
      ))}
    </ul>
  );
}

function CompareLead({ content }: { content: Comparison }) {
  return (
    <div className="flex flex-col gap-4">
      <p>{content.intro}</p>
      {content.note && (
        <p className="rounded-[20px] bg-e-fill-1 px-5 py-4 text-[15px] text-e-fg-2 leading-[1.6]">
          {content.note}
        </p>
      )}
    </div>
  );
}

function CompareCta({ content }: { content: Comparison }) {
  return (
    <DownloadCta
      className="mt-24 lg:mt-32"
      footer={
        <>
          Free forever · MIT license ·{" "}
          <TextLink href={githubRepoUrl}>Open source on GitHub</TextLink>
          {content.ctaCredit}
        </>
      }
      text={content.ctaText ?? defaultCtaText}
      title={content.ctaTitle}
    />
  );
}

export function ComparePage({ content }: { content: Comparison }) {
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
      compact
      lead={<CompareLead content={content} />}
      meta={`Echo vs ${content.competitor}`}
      muted={content.muted}
      title={content.title}
    >
      <Highlights content={content} />
      <section
        aria-labelledby="compare-table-title"
        className="mt-14 flex flex-col gap-8"
      >
        <h2 className={sectionTitleClass} id="compare-table-title">
          Feature by feature
        </h2>
        <ComparisonTable competitor={content.competitor} rows={content.rows} />
      </section>
      <section
        aria-labelledby="compare-cards-title"
        className="mt-24 flex flex-col gap-8"
      >
        <h2 className={sectionTitleClass} id="compare-cards-title">
          {content.cardsTitle}
        </h2>
        <WinCards cards={content.cards} />
      </section>
      <CompareCta content={content} />
    </PageShell>
  );
}
