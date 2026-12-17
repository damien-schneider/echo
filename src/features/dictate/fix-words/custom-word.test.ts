import { describe, expect, it } from "bun:test";
import { cleanCustomWord } from "@/features/dictate/fix-words/custom-word";

describe("a custom word", () => {
  it("is trimmed and stripped of markup", () => {
    expect(cleanCustomWord("  <Voxtral>  ", [])).toBe("Voxtral");
  });

  it("is refused when empty, spaced, too long or already listed", () => {
    expect(cleanCustomWord("   ", [])).toBeNull();
    expect(cleanCustomWord("vox trail", [])).toBeNull();
    expect(cleanCustomWord("a".repeat(51), [])).toBeNull();
    expect(cleanCustomWord("Léa", ["Léa"])).toBeNull();
  });
});
