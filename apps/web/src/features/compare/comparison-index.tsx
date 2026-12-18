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
        <h3 className="font-semibold text-[18px] text-e-fg-1 tracking-[-0.2px]">
          Echo vs {item.competitor}
        </h3>
        <p className="flex-1 text-[14px] text-e-fg-2 leading-[1.6]">
          {item.summary}
        </p>
        <ul className="flex flex-wrap gap-1.5">
          {item.badges.map((badge) => (
            <li
              className="rounded-full bg-e-fill-2 px-2.5 py-1 font-medium text-[12px] text-e-fg-2"
              key={badge}
            >
              {badge}
            </li>
          ))}
        </ul>
        <span className={cn(linkCardCtaRecipe, "pt-1 text-[13px]")}>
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
        <h2
          className="font-dot font-extrabold text-[24px] text-e-fg-1 leading-[1.2] sm:text-[28px]"
          id={titleId}
        >
          {group.label}
        </h2>
        <p className="text-[15px] text-e-fg-3">{group.description}</p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {group.items.map((item) => (
          <ComparisonCard item={item} key={item.slug} />
        ))}
      </ul>
    </section>
  );
}
