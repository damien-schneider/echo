import { describe, expect, it } from "bun:test";
import { errorDetail, errorMessage } from "@/lib/async/error-detail";

describe("errorMessage", () => {
  it("reads what Tauri commands reject with", () => {
    expect(errorMessage("History entry not found: 42", "fallback")).toBe(
      "History entry not found: 42"
    );
    expect(errorMessage(new Error("database is locked"), "fallback")).toBe(
      "database is locked"
    );
    expect(errorMessage(null, "fallback")).toBe("fallback");
  });
});

describe("errorDetail", () => {
  it("keeps the backend reason for a muted line under friendly copy", () => {
    expect(errorDetail("database is locked")).toBe("database is locked");
    expect(errorDetail(new Error(" disk full "))).toBe("disk full");
  });

  it("has nothing to add when the backend gave no reason", () => {
    expect(errorDetail("")).toBeUndefined();
    expect(errorDetail(undefined)).toBeUndefined();
    expect(errorDetail({ code: 3 })).toBeUndefined();
  });

  it("does not repeat the title", () => {
    expect(
      errorDetail("Couldn’t load prompts.", "Couldn’t load prompts.")
    ).toBeUndefined();
  });
});
