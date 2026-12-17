import { describe, expect, it } from "bun:test";
import {
  customWordToAdd,
  trimSelection,
} from "@/features/history/list/fix-word";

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

describe("a selection in an entry", () => {
  const text = "I moved the review so North wind can join.";

  it("shrinks to the words, without spaces or punctuation around them", () => {
    const start = text.indexOf(" North");
    expect(trimSelection(text, { end: start + 12, start })).toEqual({
      end: start + 11,
      start: start + 1,
    });
    expect(
      trimSelection(text, { end: text.length, start: text.indexOf("join") })
    ).toEqual({ end: text.length - 1, start: text.indexOf("join") });
  });

  it("is ignored when it holds no words or too much text", () => {
    expect(trimSelection(text, { end: 8, start: 7 })).toBeNull();
    expect(trimSelection("x".repeat(80), { end: 80, start: 0 })).toBeNull();
    expect(trimSelection("one\ntwo", { end: 7, start: 0 })).toBeNull();
  });
});
