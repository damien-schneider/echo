import { describe, expect, it } from "bun:test";
import {
  bindingKeyLabels,
  keyLegendCopy,
  keyLegendLabel,
  withKeyIds,
} from "@/features/selection/keys/selection-keys";

describe("showing a shortcut as keycaps", () => {
  it("uses Mac symbols for modifiers on a Mac", () => {
    expect(bindingKeyLabels("Alt+1", "mac")).toEqual(["⌥", "1"]);
    expect(bindingKeyLabels("ctrl+option+space", "mac")).toEqual([
      "⌃",
      "⌥",
      "Space",
    ]);
    expect(bindingKeyLabels("command+shift+k", "mac")).toEqual(["⌘", "⇧", "K"]);
  });

  it("names modifiers on Windows and Linux", () => {
    expect(bindingKeyLabels("Alt+1", "windows")).toEqual(["Alt", "1"]);
    expect(bindingKeyLabels("ctrl+super+space", "linux")).toEqual([
      "Ctrl",
      "Super",
      "Space",
    ]);
  });

  it("keeps unknown keys readable", () => {
    expect(bindingKeyLabels("fn+f5", "mac")).toEqual(["fn", "F5"]);
    expect(bindingKeyLabels("", "mac")).toEqual([]);
  });
});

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

describe("keycap identity", () => {
  it("tells repeated keys apart", () => {
    expect(withKeyIds(["⇧", "⇧"]).map(({ id }) => id)).toEqual(["⇧-0", "⇧-1"]);
  });
});
