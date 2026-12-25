import { describe, expect, it } from "bun:test";
import {
  mergeEntries,
  parseDictionaryFile,
  parseVariants,
  saveEntry,
} from "@/components/settings/cleanup/dictionary-entries";

const VOXTRAL = { canonical: "Voxtral", variants: ["vox trail"] };

describe("spelling fixes", () => {
  it("splits variants on commas and new lines", () => {
    expect(parseVariants("vox trail, voxtrail\n vox trail ,")).toEqual([
      "vox trail",
      "voxtrail",
    ]);
  });

  it("adds an entry unless its spelling is empty or already listed", () => {
    expect(saveEntry([], { canonical: " Léa ", variants: "lea" })).toEqual([
      { canonical: "Léa", variants: ["lea"] },
    ]);
    expect(
      saveEntry([VOXTRAL], { canonical: "voxtral", variants: "" })
    ).toBeNull();
    expect(saveEntry([], { canonical: "  ", variants: "x" })).toBeNull();
  });

  it("replaces the entry being edited, even keeping its spelling", () => {
    expect(
      saveEntry(
        [VOXTRAL],
        { canonical: "Voxtral", variants: "box trail" },
        "Voxtral"
      )
    ).toEqual([{ canonical: "Voxtral", variants: ["box trail"] }]);
  });

  it("imports a valid file and keeps the first of repeated spellings", () => {
    const file = JSON.stringify([
      VOXTRAL,
      { canonical: "VOXTRAL", variants: ["other"] },
      { canonical: "Léa", variants: ["lea", " "] },
    ]);
    expect(parseDictionaryFile(file)).toEqual([
      VOXTRAL,
      { canonical: "Léa", variants: ["lea"] },
    ]);
  });

  it("refuses files that are not a dictionary", () => {
    expect(parseDictionaryFile("{")).toBeNull();
    expect(parseDictionaryFile('[{"canonical": 3}]')).toBeNull();
  });

  it("merges an import into the list instead of replacing it", () => {
    const lea = { canonical: "Léa", variants: ["lea"] };
    expect(
      mergeEntries(
        [VOXTRAL, lea],
        [
          { canonical: "voxtral", variants: ["voxtrail", "vox trail"] },
          { canonical: "Ollama", variants: ["o llama"] },
        ]
      )
    ).toEqual([
      { canonical: "Voxtral", variants: ["vox trail", "voxtrail"] },
      lea,
      { canonical: "Ollama", variants: ["o llama"] },
    ]);
  });
});
