import { Button } from "@ctrl-ui/react/ui/button";
import { AnimatePresence, type MotionValue, m } from "motion/react";
import { GlyphSwap } from "@/features/overlay-controls/glyph/glyph-swap";
import type { ActivityAction } from "@/features/overlay-controls/recording-overlay-state";
import { IslandLabeledButton } from "@/features/overlay-notification/activity/island-buttons";
import { PendingDots } from "@/features/overlay-notification/activity/pending-dots";
import { VoiceBars } from "@/features/overlay-notification/activity/voice-bars";
import { FinishMark } from "@/features/overlay-notification/finish-mark/finish-mark";

export interface ActivityIslandAction extends ActivityAction {
  onAction: () => void;
}

interface FinishButtonProps {
  action: ActivityIslandAction;
  hasText: boolean;
  isHovered: boolean;
  voice: MotionValue<number>;
}

type FinishFace = "level" | "mark" | "pending";

// the design's waiting dots, then bars for the voice; once words arrive the mark offers the check
const finishFaceOf = ({ action, hasText }: FinishButtonProps): FinishFace => {
  if (action.isPending) {
    return "pending";
  }
  return hasText ? "mark" : "level";
};

const FinishGlyph = ({
  face,
  ...props
}: FinishButtonProps & { face: FinishFace }) => {
  if (face === "pending") {
    return <PendingDots />;
  }
  if (face === "level") {
    return <VoiceBars voice={props.voice} />;
  }
  return (
    <FinishMark
      hasText={props.hasText}
      isHovered={props.isHovered}
      voice={props.voice}
    />
  );
};

const FinishButton = (props: FinishButtonProps) => {
  const { action, hasText } = props;
  const face = finishFaceOf(props);
  return (
    <Button
      aria-label={action.title}
      className="echo-island-activity-submit"
      data-face={face}
      data-lit={hasText}
      disabled={action.isPending}
      iconOnly={face === "mark"}
      onClick={action.onAction}
      size="sm"
      title={action.title}
      variant={hasText ? "solid" : "ghost"}
    >
      <GlyphSwap glyph={face}>
        <FinishGlyph face={face} {...props} />
      </GlyphSwap>
    </Button>
  );
};

const ActivityActionButton = (props: FinishButtonProps) => {
  const { action } = props;
  if (action.face === null) {
    return <FinishButton {...props} />;
  }
  return (
    <IslandLabeledButton
      disabled={action.isPending}
      label={action.face.label}
      name={action.title}
      onClick={action.onAction}
      tone={action.face.tone}
    />
  );
};

const ACTION_HIDDEN = {
  filter: "blur(2px)",
  opacity: 0,
  transform: "scale(0.8)",
} as const;
const ACTION_SHOWN = {
  filter: "none",
  opacity: 1,
  transform: "scale(1)",
} as const;
const ACTION_SWAP = { duration: 0.18, ease: [0.22, 1, 0.36, 1] } as const;

interface ActivityActionSlotProps extends Omit<FinishButtonProps, "action"> {
  action: ActivityIslandAction | null;
}

export const ActivityActionSlot = ({
  action,
  ...glyph
}: ActivityActionSlotProps) => (
  <AnimatePresence initial={false}>
    {action ? (
      <m.span
        animate={ACTION_SHOWN}
        className="echo-island-activity-action"
        exit={ACTION_HIDDEN}
        initial={ACTION_HIDDEN}
        key="action"
        transition={ACTION_SWAP}
      >
        <ActivityActionButton action={action} {...glyph} />
      </m.span>
    ) : null}
  </AnimatePresence>
);
