import { describe, expect, test } from "bun:test";
import { formatPostDate, parseContent } from "@/features/blog/parse-content";

describe("parseContent", () => {
  test("splits headings, lists and paragraphs", () => {
    const nodes = parseContent(
      "## Title\n\n- one\n- two\n\nPlain text\nnext\n\n"
    );
    expect(nodes.map((node) => node.type)).toEqual([
      "heading",
      "list",
      "paragraph",
    ]);
    const [heading, list] = nodes;
    expect(heading).toEqual({
      key: "heading-0",
      text: "Title",
      type: "heading",
    });
    expect(list).toEqual({
      items: ["one", "two"],
      key: "list-1",
      type: "list",
    });
  });

  test("a block mixing bullets and text stays a paragraph", () => {
    const [node] = parseContent("- one\nnot a bullet");
    expect(node?.type).toBe("paragraph");
  });

  test("formats dates in UTC", () => {
    expect(formatPostDate("2026-01-01T00:00:00Z")).toBe("January 1, 2026");
  });
});
