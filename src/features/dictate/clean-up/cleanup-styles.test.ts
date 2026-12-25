import { describe, expect, it } from "bun:test";
import { cleanupStyles } from "@/features/dictate/clean-up/cleanup-styles";

const ENTRIES = [
  { id: "correct", instruction: "", locked: true, name: "Correct" },
  { id: "natural", instruction: "", locked: true, name: "Natural" },
  { id: "reply", instruction: "Draft a reply.", locked: false, name: "Reply" },
];

describe("clean-up styles", () => {
  it("lists Off first, then every prompt", () => {
    expect(cleanupStyles(ENTRIES).map((style) => style.value)).toEqual([
      "none",
      "correct",
      "natural",
      "reply",
    ]);
  });

  it("shows a prompt's own instruction when there is no built-in example", () => {
    expect(cleanupStyles(ENTRIES).at(-1)?.example).toBe("Draft a reply.");
  });
});
