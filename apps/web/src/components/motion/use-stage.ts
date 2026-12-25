import { type RefObject, useEffect, useReducer } from "react";
import {
  initialStageState,
  type StageStep,
  stageReducer,
  stepIndex,
} from "@/components/motion/stage-state";
import { useInView } from "@/components/motion/use-in-view";
import { usePrefersReducedMotion } from "@/components/motion/use-reduced-motion";

export interface Stage<
  TId extends string,
  TElement extends HTMLElement = HTMLDivElement,
> {
  // Reduced motion leaves no loop to pause, so the control hides.
  canPause: boolean;
  id: TId;
  isPaused: boolean;
  isPlaying: boolean;
  jumpTo: (id: TId) => void;
  ref: RefObject<TElement | null>;
  togglePause: () => void;
}

// Step 0 is the resting frame: the server renders it, reduced motion keeps it, loops return to it.
export function useStage<
  TId extends string,
  TElement extends HTMLElement = HTMLDivElement,
>(steps: readonly [StageStep<TId>, ...StageStep<TId>[]]): Stage<TId, TElement> {
  const { isInView, ref } = useInView<TElement>();
  const isReduced = usePrefersReducedMotion();
  const [state, dispatch] = useReducer(stageReducer, initialStageState);
  const isPlaying = isInView && !isReduced && !state.isPaused;
  const step = (isReduced ? undefined : steps[state.index]) ?? steps[0];

  useEffect(() => {
    if (!isPlaying) {
      return;
    }
    const timer = window.setTimeout(
      () => dispatch({ length: steps.length, type: "advance" }),
      step.ms
    );
    return () => window.clearTimeout(timer);
  }, [isPlaying, step, steps.length]);

  return {
    canPause: !isReduced,
    id: step.id,
    isPaused: state.isPaused,
    isPlaying,
    jumpTo: (id) => dispatch({ index: stepIndex(steps, id), type: "jump" }),
    ref,
    togglePause: () => dispatch({ type: "toggle-pause" }),
  };
}
