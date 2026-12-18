/// Only whether the action row is out — chat and the model panel are notification state.
interface IslandControlState {
  isControlsOpen: boolean;
}

/// Leaving: the actions fade while the shell keeps its size. Closing: the shell folds.
export type IslandControlMotionPhase =
  | "compact"
  | "open"
  | "leaving"
  | "closing";

type IslandControlMotionState = IslandControlState & {
  motionPhase: IslandControlMotionPhase;
};

/// --e-dur-1: the actions are gone before the shell's edge can reach them.
export const ISLAND_ACTIONS_EXIT_SECONDS = 0.12;

export const initialIslandControlMotionState: IslandControlMotionState = {
  isControlsOpen: false,
  motionPhase: "compact",
};

export const revealIslandControls = (): IslandControlMotionState => ({
  isControlsOpen: true,
  motionPhase: "open",
});

export const beginIslandCollapse = (
  state: IslandControlMotionState
): IslandControlMotionState => {
  if (state.motionPhase !== "open") {
    return state;
  }
  return { ...state, motionPhase: "leaving" };
};

export const finishIslandLeave = (
  state: IslandControlMotionState
): IslandControlMotionState => {
  if (state.motionPhase !== "leaving") {
    return state;
  }
  return { isControlsOpen: false, motionPhase: "closing" };
};

export const finishIslandCollapse = (
  state: IslandControlMotionState
): IslandControlMotionState => {
  if (state.motionPhase !== "closing") {
    return state;
  }
  return initialIslandControlMotionState;
};
