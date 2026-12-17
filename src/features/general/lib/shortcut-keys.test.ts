import { describe, expect, it } from "bun:test";
import { shortcutKeyLabels } from "@/features/general/lib/shortcut-keys";

describe("shortcut key labels", () => {
  it("shows Mac modifiers as symbols", () => {
    expect(shortcutKeyLabels("option+space", "mac")).toEqual(["⌥", "Space"]);
    expect(shortcutKeyLabels("command+shift+k", "mac")).toEqual([
      "⌘",
      "⇧",
      "K",
    ]);
  });

  it("spells modifiers out on Windows and Linux", () => {
    expect(shortcutKeyLabels("ctrl+shift+space", "linux")).toEqual([
      "Ctrl",
      "Shift",
      "Space",
    ]);
    expect(shortcutKeyLabels("Alt+Space", "windows")).toEqual(["Alt", "Space"]);
  });

  it("returns no keys for an empty binding", () => {
    expect(shortcutKeyLabels("", "mac")).toEqual([]);
    expect(shortcutKeyLabels(undefined, "mac")).toEqual([]);
  });
});
