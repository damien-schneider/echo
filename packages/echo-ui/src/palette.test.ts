import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

const palettePath = new URL("./palette.css", import.meta.url);
const paletteCss = readFileSync(palettePath, "utf8");

const [lightBlock = "", darkBlock = ""] = paletteCss.split(/^\.dark,$/m);

const tokenPattern = /--e-([a-z0-9-]+):\s*(#[0-9a-f]{6,8});/g;

const readTokens = (block: string) =>
  new Map(
    Array.from(block.matchAll(tokenPattern), ([, name = "", hex = ""]) => [
      name,
      hex,
    ])
  );

const channel = (hex: string, offset: number) =>
  Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;

const linear = (value: number) =>
  value <= 0.039_28 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;

const luminance = (hex: string) =>
  0.2126 * linear(channel(hex, 1)) +
  0.7152 * linear(channel(hex, 3)) +
  0.0722 * linear(channel(hex, 5));

const contrast = (first: string, second: string) => {
  const [high, low] = [luminance(first), luminance(second)].sort(
    (a, b) => b - a
  );
  return ((high ?? 0) + 0.05) / ((low ?? 0) + 0.05);
};

const themes = [
  { name: "light", tokens: readTokens(lightBlock) },
  { name: "dark", tokens: readTokens(darkBlock) },
] as const;

// Page, window and surface backgrounds that hold readable text.
const textBackgrounds = ["bg", "bg-deep", "surface", "surface-hi"] as const;
const readableText = ["fg-1", "fg-2", "fg-3", "rec-text"] as const;

describe.each(themes)("$name palette", ({ tokens }) => {
  test.each(readableText)("%s reaches 4.5:1 on every text background", (fg) => {
    const foreground = tokens.get(fg) ?? "";
    const tooFaint = textBackgrounds.filter(
      (background) => contrast(foreground, tokens.get(background) ?? "") < 4.5
    );
    expect(tooFaint).toEqual([]);
  });

  test("fg-3 stays quieter than fg-2", () => {
    const background = tokens.get("bg") ?? "";
    expect(contrast(tokens.get("fg-3") ?? "", background)).toBeLessThan(
      contrast(tokens.get("fg-2") ?? "", background)
    );
  });
});
