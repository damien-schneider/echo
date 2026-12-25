import { describe, expect, it } from "bun:test";
import { selectionKeyFacts } from "@/features/selection/keys/facts/use-selection-key-facts";
import { LOADING, loaded } from "@/lib/async/load-state";

const binding = (id: string, keys: string) => ({
  current_binding: keys,
  default_binding: keys,
  description: "",
  id,
  name: id,
});

const library = loaded([
  { id: "natural", instruction: "", locked: true, name: "Natural" },
  { id: "translate", instruction: "", locked: false, name: "Translate" },
]);

describe("selection key facts", () => {
  it("names each key's shortcut and the prompt it runs", () => {
    const facts = selectionKeyFacts({
      bindings: {
        chat: binding("chat", "option+2"),
        polish: binding("polish", "option+1"),
      },
      chatPrompt: "translate",
      library,
      platform: "mac",
      polishPrompt: "natural",
    });
    expect(facts.polish.keys).toEqual(["⌥", "1"]);
    expect(facts.polish.promptName).toBe("Natural");
    expect(facts.chat.keys).toEqual(["⌥", "2"]);
    expect(facts.chat.promptName).toBe("Translate");
    expect(facts.save.keys.length).toBeGreaterThan(0);
  });

  it("has no keys for an unbound action and no name for a missing prompt", () => {
    const facts = selectionKeyFacts({
      bindings: {},
      chatPrompt: null,
      library,
      platform: "windows",
      polishPrompt: "deleted-prompt",
    });
    expect(facts.chat).toEqual({
      binding: undefined,
      keys: [],
      promptName: undefined,
    });
    expect(facts.polish.promptName).toBeUndefined();
  });

  it("waits for the prompt library before naming prompts", () => {
    const facts = selectionKeyFacts({
      bindings: undefined,
      chatPrompt: "translate",
      library: LOADING,
      platform: "linux",
      polishPrompt: "natural",
    });
    expect(facts.polish.promptName).toBeUndefined();
    expect(facts.chat.promptName).toBeUndefined();
  });
});
