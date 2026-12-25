import { describe, expect, it } from "bun:test";
import { describeLine, sourceLines } from "@/test/source-files";

// Font sizes come from the type-* scale in packages/echo-ui/src/theme.css.
const RAW_FONT_SIZE =
  /\btext-(?:\[\d+(?:\.\d+)?(?:px|rem|em)\]|xs|sm|base|lg|\d?xl)(?![\w-])/;

describe("type scale", () => {
  it("catches a raw font size", () => {
    expect(RAW_FONT_SIZE.test('"font-medium text-[13px]"')).toBe(true);
    expect(RAW_FONT_SIZE.test('"text-xs"')).toBe(true);
    expect(RAW_FONT_SIZE.test('"type-label text-e-fg-3"')).toBe(false);
  });

  it("sizes app text with type-* utilities only", () => {
    const raw = sourceLines()
      .filter(({ text }) => RAW_FONT_SIZE.test(text))
      .map(describeLine);
    expect(raw).toEqual([]);
  });
});
