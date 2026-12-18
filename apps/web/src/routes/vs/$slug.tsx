import { createFileRoute, notFound } from "@tanstack/react-router";
import { ComparePage } from "@/features/compare/compare-page";
import { findComparison } from "@/features/compare/comparisons";
import { pageHead } from "@/features/seo/page-head";

export const Route = createFileRoute("/vs/$slug")({
  component: ComparisonPage,
  head: ({ params }) => {
    const comparison = findComparison(params.slug);
    if (!comparison) {
      return {};
    }
    return pageHead({
      description: comparison.description,
      path: `/vs/${comparison.slug}`,
      title: `Echo vs ${comparison.competitor}: ${comparison.title} ${comparison.muted}`,
    });
  },
  // Content holds JSX, so the loader only checks the slug and the page reads the data itself.
  loader: ({ params }) => {
    if (!findComparison(params.slug)) {
      throw notFound();
    }
  },
});

function ComparisonPage() {
  const { slug } = Route.useParams();
  const comparison = findComparison(slug);
  if (!comparison) {
    return null;
  }
  return <ComparePage content={comparison} />;
}
