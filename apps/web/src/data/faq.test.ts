import { describe, expect, test } from "bun:test";
import {
  faqEntries,
  faqPageSchema,
  featuredFaqEntries,
  filterFaqEntries,
} from "@/data/faq";

describe("faq data", () => {
  test("landing shows the six featured questions", () => {
    expect(featuredFaqEntries).toHaveLength(6);
    expect(featuredFaqEntries[0]?.question).toBe(
      "Does anything leave my computer?"
    );
  });

  test("entry ids are unique", () => {
    const ids = new Set(faqEntries.map((entry) => entry.id));
    expect(ids.size).toBe(faqEntries.length);
  });

  test("filters by category and query, ignoring case", () => {
    const privacy = filterFaqEntries(faqEntries, {
      category: "privacy",
      query: "",
    });
    expect(privacy.every((entry) => entry.category === "privacy")).toBe(true);
    const disk = filterFaqEntries(faqEntries, {
      category: "all",
      query: "  DISK ",
    });
    expect(disk.map((entry) => entry.id)).toContain("disk-space");
    expect(
      filterFaqEntries(faqEntries, { category: "all", query: "zzzz" })
    ).toHaveLength(0);
  });

  test("schema lists every question", () => {
    const schema = JSON.parse(faqPageSchema(featuredFaqEntries));
    expect(schema["@type"]).toBe("FAQPage");
    expect(schema.mainEntity).toHaveLength(6);
  });
});
