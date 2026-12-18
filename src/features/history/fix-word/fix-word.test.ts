import { describe, expect, it } from "bun:test";
import { trimSelection } from "@/features/history/fix-word/fix-word";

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
