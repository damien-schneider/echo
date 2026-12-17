import { describe, expect, it } from "bun:test";
import type { PromptEntry } from "@/features/prompts/prompt-library-store";
import {
  canLeaveSurface,
  promptRefFromChoice,
  surfaceChanges,
  surfaceChoices,
  surfacesUsing,
} from "@/features/prompts/prompt-surfaces";

const library: PromptEntry[] = [
  { id: "natural", instruction: "Fix it.", locked: true, name: "Natural" },
  {
    id: "translate",
    instruction: "Translate it.",
    locked: false,
    name: "Translate",
  },
];

describe("choosing the prompt a surface uses", () => {
  it("offers Off for dictation so the raw transcript can be pasted", () => {
    expect(surfaceChoices("dictation", library)).toEqual([
      { label: "Off", value: "none" },
      { label: "Natural", value: "natural" },
      { label: "Translate", value: "translate" },
    ]);
  });

  it("always runs a prompt for Polish", () => {
    expect(surfaceChoices("polish", library).map((c) => c.label)).toEqual([
      "Natural",
      "Translate",
    ]);
  });

  it("offers Free chat so the island can stay a plain conversation", () => {
    expect(surfaceChoices("chat", library)[0]).toEqual({
      label: "Free chat",
      value: "none",
    });
  });

  it("stores the empty choice as no prompt", () => {
    expect(promptRefFromChoice("none")).toBeNull();
    expect(promptRefFromChoice("translate")).toBe("translate");
  });
});

describe("where a prompt is used", () => {
  const refs = { chat: null, dictation: "natural", polish: "natural" };

  it("lists the surfaces that run it, in Dictation, Polish, Chat order", () => {
    expect(surfacesUsing("natural", refs)).toEqual(["dictation", "polish"]);
    expect(surfacesUsing("translate", refs)).toEqual([]);
  });

  it("points newly picked surfaces at the prompt", () => {
    expect(
      surfaceChanges({
        picked: ["dictation", "polish", "chat"],
        promptId: "translate",
        refs,
      })
    ).toEqual([
      { prompt: "translate", surface: "dictation" },
      { prompt: "translate", surface: "polish" },
      { prompt: "translate", surface: "chat" },
    ]);
  });

  it("turns off surfaces that no longer use it, except Polish", () => {
    expect(surfaceChanges({ picked: [], promptId: "natural", refs })).toEqual([
      { prompt: null, surface: "dictation" },
    ]);
  });

  it("changes nothing when the picks match the settings", () => {
    expect(
      surfaceChanges({
        picked: ["dictation", "polish"],
        promptId: "natural",
        refs,
      })
    ).toEqual([]);
  });

  it("knows Polish always runs a prompt", () => {
    expect(canLeaveSurface("polish")).toBe(false);
    expect(canLeaveSurface("chat")).toBe(true);
  });
});
