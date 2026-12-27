import { describe, expect, it } from "bun:test";
import {
  shortcutFailureMessage,
  shortcutFailureRecovery,
} from "@/features/shortcuts/shortcut-failures";

const failure = {
  affectsEveryShortcut: false,
  binding: "option+space",
  bindingId: "transcribe",
  reason: "Fn shortcuts need Accessibility access.",
};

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

  it("never suggests other keys when the desktop refuses them all", () => {
    const refused = {
      ...failure,
      affectsEveryShortcut: true,
      reason: "This desktop can’t run app shortcuts.",
    };
    expect(shortcutFailureMessage(refused, "linux")).toBe(
      "Couldn’t turn on Echo’s shortcuts."
    );
    expect(shortcutFailureRecovery(refused)).toBe(refused.reason);
  });
});
