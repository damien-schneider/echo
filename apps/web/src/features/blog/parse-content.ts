export type ContentNode =
  | { key: string; text: string; type: "heading" | "paragraph" }
  | { items: string[]; key: string; type: "list" };

function toNode(block: string, index: number): ContentNode {
  if (block.startsWith("## ")) {
    return { key: `heading-${index}`, text: block.slice(3), type: "heading" };
  }
  const lines = block.split("\n");
  if (lines.every((line) => line.startsWith("- "))) {
    return {
      items: lines.map((line) => line.slice(2)),
      key: `list-${index}`,
      type: "list",
    };
  }
  return { key: `para-${index}`, text: block, type: "paragraph" };
}

// Posts are a tiny markdown subset: "## " headings, "- " lists, blank-line paragraphs.
export function parseContent(raw: string): ContentNode[] {
  return raw
    .split("\n\n")
    .map((block) => block.trim())
    .filter((block) => block !== "")
    .map(toNode);
}

export function formatPostDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
    year: "numeric",
  });
}
