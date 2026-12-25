import { describe, expect, it } from "bun:test";
import {
  parseShortcutFailure,
  shortcutFailureMessage,
  shortcutFailureRecovery,
} from "@/features/shortcuts/shortcut-failures";

const failure = {
  binding: "option+space",
  bindingId: "transcribe",
  reason: "Fn shortcuts need Accessibility access.",
};

describe("shortcut failure parsing", () => {
  it("accepts what the backend publishes", () => {
    expect(parseShortcutFailure(failure)).toEqual(failure);
  });

  it("rejects a payload it cannot trust", () => {
    expect(parseShortcutFailure({ bindingId: "transcribe" })).toBeNull();
    expect(parseShortcutFailure(null)).toBeNull();
  });
});

describe("shortcut failure toast", () => {
  it("names the keys the way the platform writes them", () => {
    expect(shortcutFailureMessage(failure, "mac")).toBe(
      "Couldn’t turn on ⌥ Space."
    );
    expect(
      shortcutFailureMessage({ ...failure, binding: "ctrl+space" }, "windows")
    ).toBe("Couldn’t turn on Ctrl Space.");
  });

  it("says where to pick other keys after the backend's reason", () => {
    expect(shortcutFailureRecovery(failure)).toBe(
      "Fn shortcuts need Accessibility access. Pick other keys in Dictate › Record."
    );
    expect(
      shortcutFailureRecovery({ ...failure, bindingId: "polish", reason: "" })
    ).toBe("Pick other keys in Selection › Keys.");
  });
});
