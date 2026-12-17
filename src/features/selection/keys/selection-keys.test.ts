import { describe, expect, it } from "bun:test";
import {
  keyLegendCopy,
  keyLegendLabel,
} from "@/features/selection/keys/selection-keys";

describe("the key legend", () => {
  it("labels each key the way it is pressed", () => {
    expect(keyLegendLabel("polish", ["⌥", "1"])).toBe("⌥ 1 · POLISH");
    expect(keyLegendLabel("save", ["⇧", "⇧"])).toBe("SHIFT TWICE · SAVE");
  });

  it("names the prompt each key runs", () => {
    expect(
      keyLegendCopy({ id: "polish", promptName: "Natural", saveEnabled: true })
    ).toBe("Rewrites the selection in place with your Natural prompt.");
    expect(keyLegendCopy({ id: "chat", saveEnabled: true })).toBe(
      "Opens the island so you can ask about the selection."
    );
    expect(
      keyLegendCopy({ id: "chat", promptName: "Reply", saveEnabled: true })
    ).toBe("Opens the island on the selection and runs Reply.");
  });

  it("says when saving with Shift twice is off", () => {
    expect(keyLegendCopy({ id: "save", saveEnabled: false })).toBe(
      "Off. Turn it on to save the selection to History."
    );
  });
});
