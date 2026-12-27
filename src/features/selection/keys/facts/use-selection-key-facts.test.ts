import { describe, expect, it } from "bun:test";
import { selectionKeyFacts } from "@/features/selection/keys/facts/use-selection-key-facts";
import { LOADING, loaded } from "@/lib/async/load-state";

const library = loaded([
  { id: "natural", instruction: "", locked: true, name: "Natural" },
  { id: "translate", instruction: "", locked: false, name: "Translate" },
]);

const sources = {
  abilities: { canReadSelections: true, canSaveWithDoubleShift: true },
  chatKeys: ["⌥", "2"],
  chatPrompt: "translate",
  library,
  platform: "mac",
  polishKeys: ["⌥", "1"],
  polishPrompt: "natural",
  savesWithDoubleShift: true,
} as const;

describe("selection key facts", () => {
  it("names each key's shortcut and the prompt it runs", () => {
    const facts = selectionKeyFacts(sources);
    expect(facts.polish.keys).toEqual(["⌥", "1"]);
    expect(facts.polish.promptName).toBe("Natural");
    expect(facts.chat.keys).toEqual(["⌥", "2"]);
    expect(facts.chat.promptName).toBe("Translate");
    expect(facts.save.keys).toEqual(["⇧", "⇧"]);
  });

  it("names no missing prompt, and none before the library loads", () => {
    const deleted = { ...sources, polishPrompt: "deleted-prompt" };
    expect(selectionKeyFacts(deleted).polish.promptName).toBeUndefined();

    const loading = selectionKeyFacts({ ...sources, library: LOADING });
    expect(loading.polish.promptName).toBeUndefined();
    expect(loading.chat.promptName).toBeUndefined();
  });

  it("shows Shift twice only while it saves something", () => {
    const off = { ...sources, savesWithDoubleShift: false };
    expect(selectionKeyFacts(off).save.keys).toEqual([]);
  });

  it("promises only what Wayland allows", () => {
    const facts = selectionKeyFacts({
      ...sources,
      abilities: { canReadSelections: false, canSaveWithDoubleShift: false },
      platform: "linux",
    });
    expect(facts.polish.does).toBe("Rewrites the text you copied.");
    expect(facts.save.does).toBe("Doesn’t work on Wayland.");
    expect(facts.save.keys).toEqual([]);
  });
});
