import { describe, expect, it } from "bun:test";
import {
  describeLine,
  type SourceLine,
  sourceLines,
} from "@/test/source-files";

const STRAIGHT_APOSTROPHE = /[A-Za-z]'[A-Za-z]/;
const THREE_DOTS = /(?<=[\w ])\.\.\.(?![\w$([{])/;
const SPACED_EM_DASH = / — /;
const COMMENT_LINE = /^\s*(?:\/\/|\/\*|\*|\{\/\*)/;
const TRAILING_COMMENT = /(?<=[\s;,)])\/\/ .*$/;

// Model prompts aren't UI copy; the island splits backend lines on the dash.
const ALLOWED = [/^lib\/llm\//, /^features\/overlay-notification\/message\//];

const breaksCopyStyle = (text: string) =>
  STRAIGHT_APOSTROPHE.test(text) ||
  THREE_DOTS.test(text) ||
  SPACED_EM_DASH.test(text);

const codeOf = ({ text }: SourceLine) =>
  COMMENT_LINE.test(text) ? "" : text.replace(TRAILING_COMMENT, "");

describe("copy style", () => {
  it("catches straight apostrophes, three dots and spaced em dashes", () => {
    expect(breaksCopyStyle('toast.error("Couldn\'t save.")')).toBe(true);
    expect(breaksCopyStyle('"Loading..."')).toBe(true);
    expect(breaksCopyStyle('"Saved — try again"')).toBe(true);
    expect(breaksCopyStyle('"Couldn’t save. Try again."')).toBe(false);
    expect(breaksCopyStyle("{...props}")).toBe(false);
    expect(breaksCopyStyle("[...entries, ...rest]")).toBe(false);
  });

  it("writes ’, … and two sentences in app strings", () => {
    const offending = sourceLines()
      .filter(({ file }) => !ALLOWED.some((allowed) => allowed.test(file)))
      .filter((line) => breaksCopyStyle(codeOf(line)))
      .map(describeLine);
    expect(offending).toEqual([]);
  });
});
