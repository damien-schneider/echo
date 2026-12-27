import { beforeEach, describe, expect, it } from "bun:test";
import {
  draftOf,
  hasUnsavedChanges,
  storedDrafts,
  usePromptDraftsStore,
} from "@/features/prompt-editor/drafts/prompt-drafts";

const saved = {
  instruction: "Translate into French.",
  name: "Translate",
  picked: ["chat" as const],
};

const drafts = () => usePromptDraftsStore.getState();

describe("prompt drafts", () => {
  beforeEach(() => usePromptDraftsStore.setState({ drafts: {} }));

  it("keeps what was typed on top of what is saved", () => {
    drafts().edit("translate", { name: "To German" });
    drafts().edit("translate", { instruction: "Translate into German." });

    expect(draftOf(saved, drafts().drafts.translate)).toEqual({
      instruction: "Translate into German.",
      name: "To German",
      picked: ["chat"],
    });
  });

  it("has nothing to save once the text is back to what it was", () => {
    expect(hasUnsavedChanges(saved, undefined)).toBeFalse();
    expect(hasUnsavedChanges(saved, { name: "Translat" })).toBeTrue();
    expect(hasUnsavedChanges(saved, { name: "Translate " })).toBeFalse();
    expect(hasUnsavedChanges(saved, { picked: [] })).toBeTrue();
    expect(hasUnsavedChanges(saved, { picked: ["polish"] })).toBeTrue();
    expect(hasUnsavedChanges(saved, { picked: ["chat"] })).toBeFalse();
  });

  it("forgets one draft and leaves the others", () => {
    drafts().edit("translate", { name: "A" });
    drafts().edit("reply", { name: "B" });
    drafts().drop("translate");

    expect(drafts().drafts).toEqual({ reply: { name: "B" } });
  });

  it("starts clean when the stored drafts cannot be read", () => {
    expect(storedDrafts({ drafts: { reply: { name: "B" } } })).toEqual({
      reply: { name: "B" },
    });
    expect(storedDrafts({ drafts: { reply: { name: 4 } } })).toEqual({});
    expect(storedDrafts(undefined)).toEqual({});
  });
});
