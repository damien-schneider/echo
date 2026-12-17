export interface SummaryBlock {
  kind: "heading" | "paragraph" | "point";
  text: string;
}

const HEADING = /^#{1,6}\s+(.*)$/;
const POINT = /^(?:[-*+]|\d+[.)])\s+(.*)$/;
const EMPHASIS = /(\*\*|__|\*|_|`)(.+?)\1/g;

const plain = (text: string) => text.replace(EMPHASIS, "$2").trim();

/** The Markdown summary the local model writes, as headings, points and paragraphs. */
export const summaryBlocks = (markdown: string): SummaryBlock[] =>
  markdown
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "")
    .map((line) => {
      const heading = HEADING.exec(line);
      if (heading) {
        return { kind: "heading", text: plain(heading[1] ?? "") };
      }
      const point = POINT.exec(line);
      if (point) {
        return { kind: "point", text: plain(point[1] ?? "") };
      }
      return { kind: "paragraph", text: plain(line) };
    });
