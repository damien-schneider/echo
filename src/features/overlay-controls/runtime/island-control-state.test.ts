import { describe, expect, test } from "bun:test";
import {
  beginIslandCollapse,
  finishIslandCollapse,
  finishIslandLeave,
  ISLAND_ACTIONS_EXIT_SECONDS,
  initialIslandControlMotionState,
  revealIslandControls,
} from "@/features/overlay-controls/runtime/island-control-state";

const leaving = () => beginIslandCollapse(revealIslandControls());

describe("island control motion", () => {
  test("reveal opens the controls", () => {
    expect(revealIslandControls()).toMatchObject({
      isControlsOpen: true,
      motionPhase: "open",
    });
  });

  test("collapse first lets the actions fade while the shell keeps its size", () => {
    expect(leaving()).toMatchObject({
      isControlsOpen: true,
      motionPhase: "leaving",
    });
  });

  test("once the actions are gone the shell folds", () => {
    expect(finishIslandLeave(leaving())).toMatchObject({
      isControlsOpen: false,
      motionPhase: "closing",
    });
  });

  test("collapsing an already closed handle changes nothing", () => {
    expect(beginIslandCollapse(initialIslandControlMotionState)).toBe(
      initialIslandControlMotionState
    );
  });

  test("collapsing twice keeps the first fade", () => {
    const fading = leaving();
    expect(beginIslandCollapse(fading)).toBe(fading);
  });

  test("a leave that was cancelled changes nothing", () => {
    const reopened = revealIslandControls();
    expect(finishIslandLeave(reopened)).toBe(reopened);
  });

  test("re-enter cancels a pending collapse", () => {
    const closing = finishIslandLeave(leaving());
    const reopened = revealIslandControls();

    expect(reopened).toMatchObject({
      isControlsOpen: true,
      motionPhase: "open",
    });
    expect(finishIslandCollapse(reopened)).toBe(reopened);
    expect(closing.motionPhase).toBe("closing");
  });

  test("finish collapse returns to compact mode", () => {
    const closing = finishIslandLeave(leaving());

    expect(finishIslandCollapse(closing)).toMatchObject({
      isControlsOpen: false,
      motionPhase: "compact",
    });
  });

  test("the shell waits for the actions only as long as their fade", () => {
    expect(ISLAND_ACTIONS_EXIT_SECONDS).toBeGreaterThan(0);
    expect(ISLAND_ACTIONS_EXIT_SECONDS).toBeLessThanOrEqual(0.12);
  });
});
