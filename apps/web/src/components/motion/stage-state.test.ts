import { describe, expect, test } from "bun:test";
import {
  initialStageState,
  stageReducer,
  stepIndex,
} from "@/components/motion/stage-state";

const steps = [
  { id: "rest", ms: 1000 },
  { id: "press", ms: 400 },
  { id: "listen", ms: 2000 },
] as const;

describe("stageReducer", () => {
  test("advances and loops back to the resting step", () => {
    const second = stageReducer(initialStageState, {
      length: 3,
      type: "advance",
    });
    expect(second.index).toBe(1);
    const looped = stageReducer(
      { index: 2, isPaused: false },
      { length: 3, type: "advance" }
    );
    expect(looped.index).toBe(0);
  });

  test("jumping to a step resumes a paused demo", () => {
    const state = stageReducer(
      { index: 0, isPaused: true },
      { index: 2, type: "jump" }
    );
    expect(state).toEqual({ index: 2, isPaused: false });
  });

  test("toggling pause keeps the current step", () => {
    const state = stageReducer(
      { index: 1, isPaused: false },
      { type: "toggle-pause" }
    );
    expect(state).toEqual({ index: 1, isPaused: true });
  });
});

describe("stepIndex", () => {
  test("finds a step by id and falls back to the resting step", () => {
    expect(stepIndex(steps, "listen")).toBe(2);
    expect(stepIndex<string>(steps, "missing")).toBe(0);
  });
});
