import { Button } from "@ctrl-ui/react/ui/button";
import { AnimatePresence, type MotionValue, m } from "motion/react";
import type { ActivityAction } from "@/features/overlay-controls/recording-overlay-state";
import { IslandLabeledButton } from "@/features/overlay-notification/activity/island-buttons";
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

// one node from listening to live: the mark keeps its wave while the button lights up
const FinishButton = ({
  action,
  hasText,
  isHovered,
  voice,
}: FinishButtonProps) => (
  <Button
    aria-label={action.title}
    className="echo-island-activity-submit"
    data-lit={hasText}
    disabled={action.isPending}
    iconOnly
    onClick={action.onAction}
    size="sm"
    title={action.title}
    variant={hasText ? "solid" : "ghost"}
  >
    <FinishMark
      hasText={hasText}
      isHovered={isHovered}
      isLoading={action.isPending}
      voice={voice}
    />
  </Button>
);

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
