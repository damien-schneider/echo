import { describe, expect, it } from "bun:test";
import { searchSubPages } from "@/features/navigation/navigation-search";

const destinations = (query: string) =>
  searchSubPages(query).map((match) => `${match.tab}/${match.page}`);

describe("searching sub-pages", () => {
  it("finds nothing for an empty query", () => {
    expect(searchSubPages("   ")).toEqual([]);
  });

  it("matches sub-page names regardless of case", () => {
    expect(destinations("STORAG")).toEqual(["general/storage"]);
  });

  it("matches a tab name and lists all of its sub-pages", () => {
    expect(destinations("meetings")).toEqual([
      "meetings/live",
      "meetings/past",
      "meetings/settings",
    ]);
  });

  it("matches the settings a sub-page holds", () => {
    expect(destinations("microphone")).toContain("dictate/record");
    expect(destinations("theme")).toContain("general/startup");
  });

  it("puts name matches before setting matches", () => {
    const [first] = destinations("paste");
    expect(first).toBe("dictate/paste");
  });

  it("labels each match with its tab and sub-page", () => {
    expect(searchSubPages("fix words")).toEqual([
      {
        label: "Fix words",
        page: "fix-words",
        tab: "dictate",
        tabLabel: "Dictate",
      },
    ]);
  });
});
