import { describe, expect, it } from "bun:test";
import { stepHistoryLimit } from "@/features/general/lib/history-steps";

describe("history size stepper", () => {
  it("moves along round sizes", () => {
    expect(stepHistoryLimit(100, "more")).toBe(250);
    expect(stepHistoryLimit(100, "fewer")).toBe(50);
  });

  it("snaps an odd size to the nearest step in the direction pressed", () => {
    expect(stepHistoryLimit(30, "more")).toBe(50);
    expect(stepHistoryLimit(30, "fewer")).toBe(25);
  });

  it("stops at both ends", () => {
    expect(stepHistoryLimit(5, "fewer")).toBe(5);
    expect(stepHistoryLimit(1000, "more")).toBe(1000);
    expect(stepHistoryLimit(2000, "fewer")).toBe(1000);
  });
});
