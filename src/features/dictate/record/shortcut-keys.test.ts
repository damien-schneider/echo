import { describe, expect, it } from "bun:test";
import {
  shortcutKeyLabels,
  startedWithFact,
} from "@/features/dictate/record/shortcut-keys";

describe("shortcut keycaps", () => {
  it("writes Mac modifiers as symbols", () => {
    expect(shortcutKeyLabels("option+space", "mac")).toEqual(["⌥", "Space"]);
    expect(shortcutKeyLabels("command+shift+k", "mac")).toEqual([
      "⌘",
      "⇧",
      "K",
    ]);
    expect(shortcutKeyLabels("Alt+Space", "mac")).toEqual(["⌥", "Space"]);
  });

  it("spells modifiers out elsewhere", () => {
    expect(shortcutKeyLabels("ctrl+shift+space", "linux")).toEqual([
      "Ctrl",
      "Shift",
      "Space",
    ]);
    expect(shortcutKeyLabels("super+f5", "windows")).toEqual(["Win", "F5"]);
  });

  it("keeps fn lowercase and capitalises named keys", () => {
    expect(shortcutKeyLabels("fn", "mac")).toEqual(["fn"]);
    expect(shortcutKeyLabels("ctrl+pagedown", "mac")).toEqual([
      "⌃",
      "Pagedown",
    ]);
  });

  it("returns no keys for an empty binding", () => {
    expect(shortcutKeyLabels("", "mac")).toEqual([]);
  });
});

describe("the started-with fact", () => {
  it("says whether the shortcut is pressed once or held", () => {
    expect(startedWithFact(["⌥", "Space"], false)).toBe(
      "⌥ Space, pressed once"
    );
    expect(startedWithFact(["⌥", "Space"], true)).toBe("⌥ Space, held down");
  });
});
