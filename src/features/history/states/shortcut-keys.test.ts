import { describe, expect, it } from "bun:test";
import { shortcutKeys } from "@/features/history/states/shortcut-keys";

describe("shortcut keycaps", () => {
  it("uses the Mac modifier symbols on a Mac", () => {
    expect(shortcutKeys("option+space", true)).toEqual(["⌥", "Space"]);
    expect(shortcutKeys("command+shift+k", true)).toEqual(["⌘", "⇧", "K"]);
  });

  it("spells modifiers out elsewhere", () => {
    expect(shortcutKeys("ctrl+alt+space", false)).toEqual([
      "Ctrl",
      "Alt",
      "Space",
    ]);
  });

  it("ignores stray separators", () => {
    expect(shortcutKeys(" f5 + ", false)).toEqual(["F5"]);
  });
});
