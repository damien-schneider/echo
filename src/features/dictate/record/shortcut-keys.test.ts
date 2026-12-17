import { describe, expect, it } from "bun:test";
import { startedWithFact } from "@/features/dictate/record/shortcut-keys";

describe("the started-with fact", () => {
  it("says whether the shortcut is pressed once or held", () => {
    expect(startedWithFact(["⌥", "Space"], false)).toBe(
      "⌥ Space, pressed once"
    );
    expect(startedWithFact(["⌥", "Space"], true)).toBe("⌥ Space, held down");
  });
});
