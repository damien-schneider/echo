import { describe, expect, it } from "bun:test";
import { copyName } from "@/features/prompt-editor/drafts/copy-name";

describe("the name of a copy", () => {
  it("says what it is a copy of", () => {
    expect(copyName("Correct", ["Correct", "Natural"])).toBe("Correct copy");
  });

  it("counts on when that name is taken, also for a copy of a copy", () => {
    const taken = ["Correct", "Correct copy", "Correct copy 2"];
    expect(copyName("Correct", taken)).toBe("Correct copy 3");
    expect(copyName("Correct copy", taken)).toBe("Correct copy 3");
  });
});
