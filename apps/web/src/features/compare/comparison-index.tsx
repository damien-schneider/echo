import { cn } from "@ctrl-ui/react/lib/cn";
import { DotIcon } from "@echo/ui/dot-icon";
import { Link } from "@tanstack/react-router";
import { linkCardCtaRecipe, linkCardRecipe } from "@/components/ui/interactive";
import type { ComparisonGroup } from "@/features/compare/comparisons";
import type { Comparison } from "@/features/compare/types";

function ComparisonCard({ item }: { item: Comparison }) {
  return (
    <li>
      <Link
        className={linkCardRecipe}
        params={{ slug: item.slug }}
        to="/vs/$slug"
      >
        <h3 className="type-title text-e-fg-1">Echo vs {item.competitor}</h3>
        <p className="type-body-sm flex-1 text-e-fg-2 leading-[1.6]">
          {item.summary}
        </p>
        <ul className="flex flex-wrap gap-1.5">
          {item.badges.map((badge) => (
            <li
              className="type-row-desc rounded-full bg-e-fill-2 px-2.5 py-1 font-medium text-e-fg-2"
              key={badge}
            >
              {badge}
            </li>
          ))}
        </ul>
        <span className={cn(linkCardCtaRecipe, "type-label pt-1")}>
          See comparison
          <DotIcon name="chevron-right" size={14} />
        </span>
      </Link>
    </li>
  );
}

export function ComparisonGroupSection({ group }: { group: ComparisonGroup }) {
  const titleId = `compare-${group.id}`;
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h2 className="type-headline-sm text-e-fg-1" id={titleId}>
          {group.label}
        </h2>
        <p className="type-copy-sm text-e-fg-3">{group.description}</p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {group.items.map((item) => (
          <ComparisonCard item={item} key={item.slug} />
        ))}
      </ul>
    </section>
  );
}
