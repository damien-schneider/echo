import { describe, expect, it } from "bun:test";
import {
  EXAMPLE_TEXT,
  sampleFor,
} from "@/features/prompt-editor/try-it/sample-text";

describe("the text a prompt is tried on", () => {
  it("is the last dictation, or an example without one", () => {
    expect(sampleFor({ dictation: "see you monday", typed: null })).toEqual({
      label: "Your last dictation",
      text: "see you monday",
    });
    expect(sampleFor({ dictation: "  ", typed: null })).toEqual({
      label: "An example",
      text: EXAMPLE_TEXT,
    });
  });

  it("is cut between two words when the dictation is long, and says so", () => {
    const { label, text } = sampleFor({
      dictation: "monday ".repeat(200),
      typed: null,
    });
    expect(label).toBe("The start of your last dictation");
    expect(text.length).toBeLessThanOrEqual(600);
    expect(text).toEndWith("monday");
  });

  it("is what the person typed, even nothing, and named for it", () => {
    expect(sampleFor({ dictation: "see you", typed: "" })).toEqual({
      label: "Your text",
      text: "",
    });
    expect(sampleFor({ dictation: "see you", typed: "see you" }).label).toBe(
      "Your last dictation"
    );
  });
});
