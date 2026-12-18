import { describe, expect, it } from "bun:test";
import {
  SAVE_SELECTION_BINDING,
  shortcutKeyLabels,
  shortcutName,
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

describe("shortcut names in prose", () => {
  it("joins keycaps with spaces on every platform", () => {
    expect(shortcutName("option+space", "mac")).toBe("⌥ Space");
    expect(shortcutName("ctrl+space", "windows")).toBe("Ctrl Space");
    expect(shortcutName("Alt+1", "linux")).toBe("Alt 1");
    expect(shortcutName("ctrl+v", "windows")).toBe("Ctrl V");
  });

  it("falls back when there is no binding", () => {
    expect(shortcutName(undefined, "mac")).toBe("");
    expect(shortcutName("", "windows", "your shortcut")).toBe("your shortcut");
  });

  it("writes the save-selection keys for the platform", () => {
    expect(shortcutKeyLabels(SAVE_SELECTION_BINDING, "mac")).toEqual([
      "⇧",
      "⇧",
    ]);
    expect(shortcutKeyLabels(SAVE_SELECTION_BINDING, "windows")).toEqual([
      "Shift",
      "Shift",
    ]);
  });
});

describe("keycap identity", () => {
  it("tells repeated keys apart", () => {
    expect(withKeyIds(["⇧", "⇧"]).map(({ id }) => id)).toEqual(["⇧-0", "⇧-1"]);
  });
});
