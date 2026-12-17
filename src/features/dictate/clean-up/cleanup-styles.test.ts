import { describe, expect, it } from "bun:test";
import { cleanupStyles } from "@/features/dictate/clean-up/cleanup-styles";

const ENTRIES = [
  { id: "correct", instruction: "", locked: true, name: "Correct" },
  { id: "natural", instruction: "", locked: true, name: "Natural" },
  { id: "clear", instruction: "", locked: true, name: "Clear" },
  {
    id: "translate",
    instruction: "Translate it.",
    locked: false,
    name: "Translate",
  },
  { id: "reply", instruction: "Draft a reply.", locked: false, name: "Reply" },
];

describe("clean-up styles", () => {
  it("lists Off first, then every prompt", () => {
    expect(
      cleanupStyles(ENTRIES, "natural").map((style) => style.value)
    ).toEqual(["none", "correct", "natural", "clear", "translate", "reply"]);
  });

  it("marks the style in use and fades the others by distance", () => {
    const styles = cleanupStyles(ENTRIES, "natural");
    expect(styles.map((style) => style.emphasis)).toEqual([
      "far",
      "near",
      "active",
      "near",
      "far",
      "far",
    ]);
    expect(styles[2]?.label).toBe("Natural · In use");
  });

  it("treats no prompt as Off in use", () => {
    const [off] = cleanupStyles(ENTRIES, null);
    expect(off).toMatchObject({ inUse: true, label: "Off · In use" });
  });

  it("shows a prompt's own instruction when there is no built-in example", () => {
    expect(cleanupStyles(ENTRIES, null).at(-1)?.example).toBe("Draft a reply.");
  });
});
