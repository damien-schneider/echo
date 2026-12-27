import { describe, expect, it } from "bun:test";
import {
  pasteKeysName,
  pasteMethodOptions,
} from "@/features/dictate/paste/paste-methods";

const values = (options: { value: string }[]) =>
  options.map((option) => option.value);

describe("how text arrives", () => {
  it("offers paste and copy on a Mac, with Mac keys", () => {
    const options = pasteMethodOptions("mac", true);
    expect(values(options)).toEqual(["ctrl_v", "clipboard_only"]);
    expect(options[0]?.label).toBe("Paste with ⌘ V");
  });

  it("offers typing and Shift Insert on Linux", () => {
    expect(values(pasteMethodOptions("linux", true))).toEqual([
      "ctrl_v",
      "direct",
      "shift_insert",
      "clipboard_only",
    ]);
    expect(pasteMethodOptions("linux", true)[0]?.label).toBe(
      "Paste with Ctrl V"
    );
    expect(pasteMethodOptions("linux", true)[2]?.label).toBe(
      "Paste with Shift Insert"
    );
  });

  it("names the paste keys like every other shortcut", () => {
    expect(pasteKeysName("mac")).toBe("⌘ V");
    expect(pasteKeysName("windows")).toBe("Ctrl V");
  });

  it("only copies where Echo can’t paste", () => {
    expect(values(pasteMethodOptions("linux", false))).toEqual([
      "clipboard_only",
    ]);
  });
});
