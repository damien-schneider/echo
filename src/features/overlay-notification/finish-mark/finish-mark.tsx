import {
  animate,
  type MotionValue,
  m,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { useEffect } from "react";
import { liveMarkPath } from "@/features/overlay-notification/finish-mark/finish-mark-wave";
import { useVoicePause } from "@/features/overlay-notification/finish-mark/use-voice-pause";
import "@/features/overlay-notification/finish-mark/finish-mark.css";

type FinishStage = "check" | "wave";

const FOLDING = { bounce: 0, duration: 0.45, type: "spring" } as const;
const RIPPLING = {
  duration: 1.1,
  ease: "linear",
  repeat: Number.POSITIVE_INFINITY,
} as const;
const SETTLED = { duration: 0 } as const;
const VOICE_FOLLOW = { damping: 24, stiffness: 300 } as const;
const QUIET_AMPLITUDE = 0.5;
const VOICE_AMPLITUDE = 3.5;

interface LiveStrokeOptions {
  isReducedMotion: boolean;
  stage: FinishStage;
  voice: MotionValue<number>;
}

const useLiveStroke = ({
  isReducedMotion,
  stage,
  voice,
}: LiveStrokeOptions) => {
  const isCheck = stage === "check";
  const isRippling = stage === "wave" && !isReducedMotion;
  const fold = useMotionValue(isCheck ? 1 : 0);
  const phase = useMotionValue(0);
  const level = useSpring(voice, VOICE_FOLLOW);

  useEffect(() => {
    const run = animate(
      fold,
      isCheck ? 1 : 0,
      isReducedMotion ? SETTLED : FOLDING
    );
    return () => run.stop();
  }, [fold, isCheck, isReducedMotion]);

  useEffect(() => {
    if (!isRippling) {
      return;
    }
    const from = phase.get();
    const run = animate(phase, [from, from + 1], RIPPLING);
    return () => run.stop();
  }, [isRippling, phase]);

  return useTransform(() =>
    liveMarkPath({
      amplitude: QUIET_AMPLITUDE + level.get() * VOICE_AMPLITUDE,
      fold: fold.get(),
      phase: phase.get(),
    })
  );
};

interface FinishMarkProps {
  hasText: boolean;
  isHovered: boolean;
  voice: MotionValue<number>;
}

const stageOf = (
  { hasText, isHovered }: Omit<FinishMarkProps, "voice">,
  isPaused: boolean
): FinishStage => (isHovered || (hasText && isPaused) ? "check" : "wave");

export const FinishMark = (props: FinishMarkProps) => {
  const isReducedMotion = useReducedMotion() ?? false;
  const stage = stageOf(props, useVoicePause(props.voice));
  const live = useLiveStroke({ isReducedMotion, stage, voice: props.voice });

  return (
    <svg
      aria-hidden="true"
      className="echo-finish-mark"
      data-stage={stage}
      viewBox="0 0 24 24"
    >
      <m.path className="echo-finish-mark-live" d={live} />
    </svg>
  );
};
