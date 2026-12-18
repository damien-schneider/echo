import { describe, expect, test } from "bun:test";
import {
  faqEntries,
  faqPageSchema,
  featuredFaqEntries,
  filterFaqEntries,
  matchesFaqFilter,
} from "@/data/faq";
import { formatMegabytes, totalDefaultMegabytes } from "@/data/models";
import { systemRequirements } from "@/data/requirements";

const answerOf = (id: string) =>
  faqEntries.find((entry) => entry.id === id)?.answer ?? "";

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

  test("one entry matches the same filter the list uses", () => {
    const [first] = faqEntries;
    if (!first) {
      throw new Error("FAQ has no entries");
    }
    expect(matchesFaqFilter(first, { category: "all", query: "" })).toBe(true);
    expect(
      matchesFaqFilter(first, { category: first.category, query: "" })
    ).toBe(true);
    expect(matchesFaqFilter(first, { category: "all", query: "zzzz" })).toBe(
      false
    );
    const shown = faqEntries.filter((entry) =>
      matchesFaqFilter(entry, { category: "privacy", query: "" })
    );
    expect(shown).toEqual(
      filterFaqEntries(faqEntries, { category: "privacy", query: "" })
    );
  });

  test("schema lists every question", () => {
    const schema = JSON.parse(faqPageSchema(featuredFaqEntries));
    expect(schema["@type"]).toBe("FAQPage");
    expect(schema.mainEntity).toHaveLength(6);
  });

  test("facts come from the shared data, not literals", () => {
    expect(answerOf("disk-space")).toContain(
      formatMegabytes(totalDefaultMegabytes)
    );
    expect(answerOf("computers")).toContain(systemRequirements.macos);
    expect(answerOf("computers")).toContain(systemRequirements.linux);
    expect(answerOf("shortcuts")).toContain("Ctrl Space on Windows and Linux");
  });

  test("answers name real pages, never a generic Settings", () => {
    for (const entry of faqEntries) {
      expect(entry.answer).not.toContain("in Settings");
      expect(entry.answer).not.toContain("from Settings");
    }
  });
});
