import { describe, expect, it } from "bun:test";
import { readPickedDictionary } from "@/components/settings/cleanup/dictionary-file";

const jsonFile = (text: string) =>
  new File([text], "echo-spelling-fixes.json", { type: "application/json" });

describe("reading a picked dictionary file", () => {
  it("treats no file as a cancelled pick, not an error", async () => {
    expect(await readPickedDictionary(undefined)).toEqual({
      status: "cancelled",
    });
  });

  it("reads the entries of a saved dictionary", async () => {
    const file = jsonFile(
      JSON.stringify([{ canonical: "Tauri", variants: ["tory"] }])
    );
    expect(await readPickedDictionary(file)).toEqual({
      entries: [{ canonical: "Tauri", variants: ["tory"] }],
      status: "ok",
    });
  });

  it("calls a file that isn't a dictionary invalid", async () => {
    expect(await readPickedDictionary(jsonFile("not json"))).toEqual({
      status: "invalid",
    });
    expect(await readPickedDictionary(jsonFile('{"words":1}'))).toEqual({
      status: "invalid",
    });
  });
});
