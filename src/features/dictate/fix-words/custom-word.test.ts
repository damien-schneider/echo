import { describe, expect, it } from "bun:test";
import { customWordToAdd } from "@/features/dictate/fix-words/custom-word";

describe("adding a heard word to your words", () => {
  it("saves the spelling typed, trimmed", () => {
    expect(customWordToAdd("  Northwind ", [])).toEqual({ word: "Northwind" });
  });

  it("drops characters the word list can't hold", () => {
    expect(customWordToAdd("<Léa>", [])).toEqual({ word: "Léa" });
  });

  it("refuses spaces, blanks, long words and duplicates", () => {
    expect(customWordToAdd("North wind", [])).toEqual({
      problem: "One word at a time, without spaces.",
    });
    expect(customWordToAdd("   ", [])).toEqual({
      problem: "Type the word the way it should be spelled.",
    });
    expect(customWordToAdd("x".repeat(51), [])).toEqual({
      problem: "That word is too long.",
    });
    expect(customWordToAdd("Voxtral", ["Voxtral"])).toEqual({
      problem: "“Voxtral” is already in your words.",
    });
  });
});
