import { describe, expect, it } from "bun:test";
import { recordingKeyHandlers } from "@/features/shortcuts/recording/recording-keys";
import { createShortcutKeyRecorder } from "@/features/shortcuts/recording/shortcut-key-recorder";

const keyEvent = (code: string, key: string, extra = {}) => {
  const event = {
    altKey: false,
    code,
    ctrlKey: false,
    key,
    metaKey: false,
    prevented: false,
    preventDefault: () => {
      event.prevented = true;
    },
    repeat: false,
    shiftKey: false,
    ...extra,
  };
  return event;
};

const recording = () => {
  const combos: string[] = [];
  let cancelled = 0;
  const keys = recordingKeyHandlers({
    onCancel: () => {
      cancelled += 1;
    },
    onCombo: (combo) => combos.push(combo),
    os: "mac",
    recorder: createShortcutKeyRecorder(() => undefined),
  });
  return { cancelled: () => cancelled, combos, keys };
};

describe("recording a shortcut from key events", () => {
  it("records the combo once every key is let go", () => {
    const { combos, keys } = recording();
    keys.keydown(keyEvent("AltLeft", "Alt"));
    keys.keydown(keyEvent("Space", " ", { altKey: true }));
    keys.keyup(keyEvent("Space", " ", { altKey: true }));
    expect(combos).toEqual([]);
    keys.keyup(keyEvent("AltLeft", "Alt"));
    expect(combos).toEqual(["option+space"]);
  });

  it("keeps pressed keys away from the page", () => {
    const { keys } = recording();
    const press = keyEvent("KeyK", "k");
    keys.keydown(press);
    expect(press.prevented).toBe(true);
  });

  it("cancels on Escape without recording it", () => {
    const { cancelled, combos, keys } = recording();
    const escapeKey = keyEvent("Escape", "Escape");
    keys.keydown(escapeKey);
    keys.keyup(escapeKey);
    expect(cancelled()).toBe(1);
    expect(combos).toEqual([]);
  });

  it("ignores a held key's repeats", () => {
    const { combos, keys } = recording();
    keys.keydown(keyEvent("KeyK", "k"));
    keys.keydown(keyEvent("KeyK", "k", { repeat: true }));
    keys.keyup(keyEvent("KeyK", "k"));
    expect(combos).toEqual(["k"]);
  });

  it("records fn from the backend's reports", () => {
    const { combos, keys } = recording();
    keys.fnKey(true);
    keys.keydown(keyEvent("Space", " "));
    keys.keyup(keyEvent("Space", " "));
    keys.fnKey(false);
    expect(combos).toEqual(["fn+space"]);
  });
});
