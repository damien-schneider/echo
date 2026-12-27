import { describe, expect, it } from "bun:test";
import { shortcutKeyLabels } from "@/features/shortcuts/shortcut-keys";
import { desktopKeys } from "@/features/shortcuts/status/desktop-keys";

const keycaps = (trigger: string) =>
  shortcutKeyLabels(desktopKeys(trigger), "linux");

describe("the keys a Linux desktop bound", () => {
  it("reads as the same keycaps on GNOME and on KDE", () => {
    const expected = ["Ctrl", "Shift", "Space"];
    expect(keycaps("Press <Control><Shift>space")).toEqual(expected);
    expect(keycaps("<Primary><Shift>space")).toEqual(expected);
    expect(keycaps("Ctrl+Shift+Space")).toEqual(expected);
  });

  it("keeps a lone key without the sentence around it", () => {
    expect(keycaps("Press F5")).toEqual(["F5"]);
    expect(keycaps("Press <Super>Page_Down")).toEqual(["Super", "Page down"]);
  });

  it("shows nothing when the desktop doesn't name its keys", () => {
    expect(keycaps("")).toEqual([]);
  });
});
