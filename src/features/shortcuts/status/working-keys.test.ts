import { describe, expect, it } from "bun:test";
import {
  failureOf,
  workingKeys,
} from "@/features/shortcuts/status/working-keys";

const dictate = {
  current_binding: "ctrl+shift+space",
  default_binding: "ctrl+shift+space",
  description: "",
  id: "transcribe",
  name: "Dictate",
};

const failure = {
  affectsEveryShortcut: false,
  binding: "ctrl+shift+space",
  bindingId: "transcribe",
  reason: "Another app uses it.",
};

const WORKING = { desktop: null, failures: [] };

describe("the keys that work right now", () => {
  it("are the chosen ones where Echo binds them itself", () => {
    expect(workingKeys(dictate, WORKING)).toBe("ctrl+shift+space");
    expect(workingKeys(undefined, WORKING)).toBeUndefined();
  });

  it("are the desktop's own on Wayland, and none before it bound any", () => {
    const desktop = [{ id: "transcribe", trigger: "Press <Super>d" }];
    expect(workingKeys(dictate, { desktop, failures: [] })).toBe("Super+d");
    expect(workingKeys(dictate, { desktop: [], failures: [] })).toBeUndefined();
  });

  it("are none while another app holds them", () => {
    const status = { desktop: null, failures: [failure] };
    expect(workingKeys(dictate, status)).toBeUndefined();
    expect(failureOf(dictate, status.failures)).toBe(failure);
  });

  it("come back once other keys are chosen, unless the desktop refuses them all", () => {
    const changed = { ...dictate, current_binding: "ctrl+shift+d" };
    expect(failureOf(changed, [failure])).toBeUndefined();

    const refused = { ...failure, affectsEveryShortcut: true };
    expect(failureOf(changed, [refused])).toBe(refused);
  });
});
