import { blogPosts } from "@/data/blog-posts";
import { comparisons } from "@/features/compare/comparisons";

interface SitemapEntry {
  changefreq: "weekly" | "monthly";
  path: `/${string}`;
  priority: string;
}

// /license is noindex, so it stays out.
export function sitemapEntries(): SitemapEntry[] {
  return [
    { changefreq: "weekly", path: "/", priority: "1.0" },
    { changefreq: "monthly", path: "/faq", priority: "0.8" },
    { changefreq: "weekly", path: "/blog", priority: "0.9" },
    ...blogPosts.map((post) => ({
      changefreq: "monthly" as const,
      path: `/blog/${post.slug}` as const,
      priority: "0.8",
    })),
    { changefreq: "monthly", path: "/vs", priority: "0.8" },
    ...comparisons.map((comparison) => ({
      changefreq: "monthly" as const,
      path: `/vs/${comparison.slug}` as const,
      priority: "0.7",
    })),
    { changefreq: "monthly", path: "/roadmap", priority: "0.6" },
    { changefreq: "monthly", path: "/contributing", priority: "0.5" },
    { changefreq: "monthly", path: "/legal", priority: "0.3" },
    { changefreq: "monthly", path: "/privacy", priority: "0.3" },
    { changefreq: "monthly", path: "/terms", priority: "0.3" },
  ];
}

export function buildSitemap(baseUrl: string) {
  const urls = sitemapEntries()
    .map(
      (entry) =>
        `  <url>\n    <loc>${baseUrl}${entry.path === "/" ? "" : entry.path}</loc>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;
}
