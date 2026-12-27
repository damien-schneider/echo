import { describe, expect, test } from "bun:test";
import { pageHead } from "@/features/seo/page-head";
import { SITE_URL } from "@/lib/site-links";

const metaContent = (
  head: ReturnType<typeof pageHead>,
  key: "name" | "property",
  value: string
) => head.meta.find((meta) => meta[key] === value)?.content;

describe("pageHead", () => {
  const head = pageHead({
    description: "Answers about Echo.",
    path: "/faq",
    title: "FAQ — Echo",
  });

  test("canonical and og:url point at the page itself", () => {
    expect(head.links).toEqual([{ href: `${SITE_URL}/faq`, rel: "canonical" }]);
    expect(metaContent(head, "property", "og:url")).toBe(`${SITE_URL}/faq`);
  });

  test("title and description feed every preview", () => {
    expect(head.meta[0]).toEqual({ title: "FAQ — Echo" });
    expect(metaContent(head, "name", "description")).toBe(
      "Answers about Echo."
    );
    expect(metaContent(head, "property", "og:title")).toBe("FAQ — Echo");
    expect(metaContent(head, "name", "twitter:title")).toBe("FAQ — Echo");
    expect(metaContent(head, "property", "og:description")).toBe(
      "Answers about Echo."
    );
  });

  test("the home page canonical has no trailing path", () => {
    const home = pageHead({ description: "d", path: "/", title: "t" });
    expect(home.links[0]?.href).toBe(SITE_URL);
  });

  test("noindex pages say so to robots", () => {
    const license = pageHead({
      description: "d",
      noIndex: true,
      path: "/license",
      title: "t",
    });
    expect(metaContent(license, "name", "robots")).toBe("noindex, follow");
    expect(metaContent(head, "name", "robots")).toBeUndefined();
  });
});
