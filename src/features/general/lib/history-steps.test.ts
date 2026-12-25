import { describe, expect, it } from "bun:test";
import {
  historyTrimCopy,
  stepHistoryLimit,
} from "@/features/general/lib/history-steps";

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

  it("never moves against the button pressed", () => {
    expect(stepHistoryLimit(0, "fewer")).toBe(0);
    expect(stepHistoryLimit(3, "fewer")).toBe(3);
    expect(stepHistoryLimit(2000, "more")).toBe(2000);
  });
});

describe("history trim copy", () => {
  it("names how many entries a smaller size deletes", () => {
    expect(historyTrimCopy(312)).toEqual({
      confirm: "Click again to delete the 312 oldest entries.",
      done: "Deleted the 312 oldest entries.",
    });
  });

  it("reads naturally for one entry", () => {
    expect(historyTrimCopy(1)).toEqual({
      confirm: "Click again to delete the oldest entry.",
      done: "Deleted the oldest entry.",
    });
  });

  it("still asks when the count is unknown", () => {
    expect(historyTrimCopy(null)).toEqual({
      confirm: "Click again to delete the oldest entries.",
      done: "Deleted the oldest entries.",
    });
  });
});
