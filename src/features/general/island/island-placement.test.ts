import { describe, expect, it } from "bun:test";
import { islandPlacement } from "@/features/general/island/island-placement";

describe("island preview placement", () => {
  it("docks where the island is docked", () => {
    expect(islandPlacement({ edge: "left", offset: 0.5 })).toEqual({
      along: "center",
      edge: "left",
    });
  });

  it("rounds the offset along the edge to its start, middle or end", () => {
    expect(islandPlacement({ edge: "top", offset: 0.1 }).along).toBe("start");
    expect(islandPlacement({ edge: "top", offset: 0.6 }).along).toBe("center");
    expect(islandPlacement({ edge: "top", offset: 0.9 }).along).toBe("end");
  });

  it("falls back to the middle of the right edge before settings load", () => {
    expect(islandPlacement({ edge: undefined, offset: undefined })).toEqual({
      along: "center",
      edge: "right",
    });
  });
});
