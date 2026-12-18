import { describe, expect, test } from "bun:test";
import { blogPosts } from "@/data/blog-posts";
import { comparisons } from "@/features/compare/comparisons";
import { buildSitemap, sitemapEntries } from "@/features/seo/sitemap";

const paths = sitemapEntries().map((entry) => entry.path);

describe("sitemap", () => {
  test("lists every blog post and comparison", () => {
    for (const post of blogPosts) {
      expect(paths).toContain(`/blog/${post.slug}`);
    }
    for (const comparison of comparisons) {
      expect(paths).toContain(`/vs/${comparison.slug}`);
    }
  });

  test("leaves out noindex pages", () => {
    expect(paths).not.toContain("/privacy");
    expect(paths).not.toContain("/terms");
    expect(paths).not.toContain("/license");
  });

  test("uses the same URLs as the canonical links", () => {
    const xml = buildSitemap("https://echo-app.site");
    expect(xml).toContain("<loc>https://echo-app.site</loc>");
    expect(xml).toContain("<loc>https://echo-app.site/faq</loc>");
    expect(new Set(paths).size).toBe(paths.length);
  });
});
