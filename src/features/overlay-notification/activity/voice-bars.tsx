import { cn } from "@ctrl-ui/react/lib/cn";
import {
  animate,
  type MotionStyle,
  type MotionValue,
  m,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { useEffect } from "react";

const BAR_HEIGHTS = [
  "h-1.5",
  "h-3",
  "h-5",
  "h-3.5",
  "h-2",
  "h-4",
  "h-2.5",
  "h-[5px]",
] as const;
const QUIET_SCALE = 0.3;
const SWAY = 0.35;
const VOICE_FOLLOW = { damping: 24, stiffness: 300 } as const;
const SWAYING = {
  duration: 1.1,
  ease: "linear",
  repeat: Number.POSITIVE_INFINITY,
} as const;

interface VoiceBarStyle extends MotionStyle {
  "--echo-voice-bar": MotionValue<number>;
}

interface VoiceBarProps {
  height: (typeof BAR_HEIGHTS)[number];
  index: number;
  level: MotionValue<number>;
  phase: MotionValue<number>;
}

const VoiceBar = ({ height, index, level, phase }: VoiceBarProps) => {
  const scaleY = useTransform(() => {
    const sway =
      1 - SWAY + SWAY * Math.sin(2 * Math.PI * (phase.get() + index / 8));
    return QUIET_SCALE + (1 - QUIET_SCALE) * level.get() * sway;
  });
  const barScale: VoiceBarStyle = { "--echo-voice-bar": scaleY };
  return (
    <m.span
      className={cn(
        height,
        "w-[3px] scale-y-(--echo-voice-bar) rounded-[1.5px] bg-current"
      )}
      style={barScale}
    />
  );
};

export const VoiceBars = ({ voice }: { voice: MotionValue<number> }) => {
  const level = useSpring(voice, VOICE_FOLLOW);
  const phase = useMotionValue(0);
  const isReducedMotion = useReducedMotion() ?? false;
  useEffect(() => {
    if (isReducedMotion) {
      return;
    }
    const run = animate(phase, [0, 1], SWAYING);
    return () => run.stop();
  }, [isReducedMotion, phase]);
  return (
    <span
      aria-hidden="true"
      className="echo-voice-bars flex h-[22px] items-center gap-[3px]"
    >
      {BAR_HEIGHTS.map((height, index) => (
        <VoiceBar
          height={height}
          index={index}
          key={height}
          level={level}
          phase={phase}
        />
      ))}
    </span>
  );
};
