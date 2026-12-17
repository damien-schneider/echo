import { describe, expect, it } from "bun:test";
import { summaryBlocks } from "@/features/meetings/lib/summary-blocks";

describe("summaryBlocks", () => {
  it("reads the summary's headings, points and paragraphs", () => {
    const markdown = [
      "## TL;DR",
      "Ship the docked island behind a flag on **Monday**.",
      "",
      "## Action items",
      "- Léa: test the Voxtral build",
      "* Unassigned: check memory",
      "1. Numbered point",
    ].join("\n");

    expect(summaryBlocks(markdown)).toEqual([
      { kind: "heading", text: "TL;DR" },
      {
        kind: "paragraph",
        text: "Ship the docked island behind a flag on Monday.",
      },
      { kind: "heading", text: "Action items" },
      { kind: "point", text: "Léa: test the Voxtral build" },
      { kind: "point", text: "Unassigned: check memory" },
      { kind: "point", text: "Numbered point" },
    ]);
  });

  it("ignores blank lines", () => {
    expect(summaryBlocks("\n\n")).toEqual([]);
  });
});
