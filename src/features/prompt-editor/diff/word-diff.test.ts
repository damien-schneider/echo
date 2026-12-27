import { describe, expect, it } from "bun:test";
import { wordDiff } from "@/features/prompt-editor/diff/word-diff";

const marked = (before: string, after: string) => {
  const diff = wordDiff(before, after);
  if (diff.kind !== "edited") {
    return diff.kind;
  }
  return diff.parts
    .map(({ kind, text }) => {
      if (kind === "kept") {
        return text;
      }
      return kind === "removed" ? `[-${text}-]` : `[+${text}+]`;
    })
    .join("");
};

describe("what a prompt changed", () => {
  it("marks the words that changed and leaves the rest alone", () => {
    expect(
      marked("we should of met on tuesday", "we should have met on Tuesday")
    ).toBe("we should [-of-][+have+] met on [-tuesday-][+Tuesday+]");
  });

  it("marks added punctuation without its word", () => {
    expect(marked("yes thank you for it", "yes, thank you for it.")).toBe(
      "yes[+,+] thank you for it[+.+]"
    );
  });

  it("reads neighbouring changes as one change", () => {
    expect(marked("send it um you know today", "send it later on today")).toBe(
      "send it [-um you know-][+later on+] today"
    );
  });

  it("keeps line breaks where they were", () => {
    expect(marked("Hi Sam\n\nsee you", "Hi Sam,\n\nsee you")).toBe(
      "Hi Sam[+,+]\n\nsee you"
    );
  });

  it("tells an untouched text from a rewritten one", () => {
    expect(marked("All good here.", "All good here.")).toBe("same");
    expect(
      marked("see you on Tuesday at noon", "à mardi midi, bonne journée")
    ).toBe("rewritten");
  });

  it("rebuilds both texts from its parts", () => {
    const before = "so um the plan, the plan is ok and we start monday";
    const after = "The plan is fine, and we start on Monday.";
    const diff = wordDiff(before, after);
    const textWithout = (dropped: string) =>
      diff.kind === "edited"
        ? diff.parts
            .filter(({ kind }) => kind !== dropped)
            .map(({ text }) => text)
            .join("")
        : null;
    expect(textWithout("added")).toBe(before);
    expect(textWithout("removed")).toBe(after);
  });
});
