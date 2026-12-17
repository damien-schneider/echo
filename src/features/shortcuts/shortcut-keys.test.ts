import { describe, expect, it } from "bun:test";
import {
  shortcutKeyLabels,
  withKeyIds,
} from "@/features/shortcuts/shortcut-keys";

describe("shortcut keycaps", () => {
  it("writes Mac modifiers as symbols", () => {
    expect(shortcutKeyLabels("option+space", "mac")).toEqual(["⌥", "Space"]);
    expect(shortcutKeyLabels("command+shift+k", "mac")).toEqual([
      "⌘",
      "⇧",
      "K",
    ]);
    expect(shortcutKeyLabels("Alt+1", "mac")).toEqual(["⌥", "1"]);
    expect(shortcutKeyLabels("ctrl+option+space", "mac")).toEqual([
      "⌃",
      "⌥",
      "Space",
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

  it("names the logo key after the system", () => {
    expect(shortcutKeyLabels("super+f5", "windows")).toEqual(["Win", "F5"]);
    expect(shortcutKeyLabels("ctrl+super+space", "linux")).toEqual([
      "Ctrl",
      "Super",
      "Space",
    ]);
  });

  it("keeps fn lowercase and capitalises other named keys", () => {
    expect(shortcutKeyLabels("fn+f5", "mac")).toEqual(["fn", "F5"]);
    expect(shortcutKeyLabels("ctrl+pagedown", "mac")).toEqual([
      "⌃",
      "Pagedown",
    ]);
  });

  it("ignores stray separators and empty bindings", () => {
    expect(shortcutKeyLabels(" f5 + ", "linux")).toEqual(["F5"]);
    expect(shortcutKeyLabels("", "mac")).toEqual([]);
    expect(shortcutKeyLabels(undefined, "mac")).toEqual([]);
  });
});

describe("keycap identity", () => {
  it("tells repeated keys apart", () => {
    expect(withKeyIds(["⇧", "⇧"]).map(({ id }) => id)).toEqual(["⇧-0", "⇧-1"]);
  });
});
