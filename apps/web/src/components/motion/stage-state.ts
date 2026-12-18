export interface StageStep<TId extends string> {
  id: TId;
  // How long the demo holds this step before the next one.
  ms: number;
}

export interface StageState {
  index: number;
  isPaused: boolean;
}

export type StageAction =
  | { length: number; type: "advance" }
  | { index: number; type: "jump" }
  | { type: "toggle-pause" };

export const initialStageState: StageState = { index: 0, isPaused: false };

export function stageReducer(
  state: StageState,
  action: StageAction
): StageState {
  switch (action.type) {
    case "advance":
      return { ...state, index: (state.index + 1) % action.length };
    case "jump":
      return { index: action.index, isPaused: false };
    case "toggle-pause":
      return { ...state, isPaused: !state.isPaused };
    default:
      return state;
  }
}

export function stepIndex<TId extends string>(
  steps: readonly StageStep<TId>[],
  id: TId
) {
  return Math.max(
    0,
    steps.findIndex((step) => step.id === id)
  );
}
