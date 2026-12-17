import type { MotionValue } from "motion/react";
import { type RefObject, useLayoutEffect } from "react";
import { IslandHud } from "@/features/overlay-controls/island-hud";
import {
  type ActivityDecoration,
  type ActivityVisualState,
  hasHorizontalOverflow,
} from "@/features/overlay-controls/recording-overlay-state";
import {
  ActivityActionSlot,
  type ActivityIslandAction,
} from "@/features/overlay-notification/activity/activity-action";
import { ActivityBody } from "@/features/overlay-notification/activity/activity-body";
import { IslandCloseButton } from "@/features/overlay-notification/activity/island-buttons";
import type { ActivityContent } from "@/features/overlay-notification/message/island-activity";
import "@/features/overlay-notification/activity/activity.css";

export interface ActivityDismissal {
  intent: string;
  label: string;
}

interface ActivityIslandProps {
  action: ActivityIslandAction | null;
  content: ActivityContent;
  decoration: ActivityDecoration;
  dismissal: ActivityDismissal | null;
  hasFlanks: boolean;
  isHovered: boolean;
  onDismiss: () => void;
  text: string;
  textScrollRef: RefObject<HTMLOutputElement | null>;
  visualState: ActivityVisualState;
  voice: MotionValue<number>;
}

interface ActivityTextOverflowOptions {
  text: string;
  textScrollRef: RefObject<HTMLOutputElement | null>;
}

const useActivityTextOverflow = ({
  text,
  textScrollRef,
}: ActivityTextOverflowOptions) => {
  useLayoutEffect(() => {
    const output = textScrollRef.current;
    if (!output) {
      return;
    }
    const measureOverflow = () => {
      output.classList.toggle(
        "notch-transcript-text-overflowing",
        Boolean(text) && hasHorizontalOverflow(output)
      );
    };
    measureOverflow();
    const observer = new ResizeObserver(measureOverflow);
    observer.observe(output);
    return () => {
      observer.disconnect();
      output.classList.remove("notch-transcript-text-overflowing");
    };
  }, [text, textScrollRef]);
};

// panels round wide like the design's tall islands; one-line bands stay tighter
const hudShape = (content: ActivityContent, hasFlanks: boolean) => {
  if (content.layout === "live") {
    return "tall";
  }
  return hasFlanks && content.layout === "dictation" ? "ears" : "band";
};

interface DismissOptions {
  dismissal: ActivityDismissal | null;
  isFlanked: boolean;
  onDismiss: () => void;
}

// raised stops work in flight; on the notch's flank, and for anything finished, it stays ghost
const dismissButton = ({ dismissal, isFlanked, onDismiss }: DismissOptions) =>
  dismissal ? (
    <IslandCloseButton
      glyph={dismissal.intent === "dismiss_meeting" ? "minus" : "close"}
      label={dismissal.label}
      onClose={onDismiss}
      tone={
        dismissal.intent === "cancel_operation" && !isFlanked
          ? "raised"
          : "ghost"
      }
    />
  ) : null;

// only the voice and its finish ride the notch's flanks; a message reads under it
const flanksTheNotch = (content: ActivityContent, hasFlanks: boolean) =>
  hasFlanks && (content.layout === "dictation" || content.layout === "live");

export const ActivityIsland = ({
  action,
  content,
  decoration,
  dismissal,
  hasFlanks,
  isHovered,
  onDismiss,
  text,
  textScrollRef,
  visualState,
  voice,
}: ActivityIslandProps) => {
  const isFlanked = flanksTheNotch(content, hasFlanks);
  const hasText = content.layout === "live";
  useActivityTextOverflow({ text: hasText ? text : "", textScrollRef });
  const dismiss = dismissButton({ dismissal, isFlanked, onDismiss });
  const submit = (
    <ActivityActionSlot
      action={action}
      hasText={hasText}
      isHovered={isHovered}
      voice={voice}
    />
  );
  return (
    <IslandHud
      hasFlanks={isFlanked}
      layout="activity"
      leftFlank={isFlanked ? dismiss : null}
      rightFlank={isFlanked ? submit : null}
      shape={hudShape(content, isFlanked)}
    >
      <section
        aria-busy={visualState === "processing"}
        aria-label="Echo activity"
        className="echo-island-activity"
        data-decoration={decoration}
        data-flanked={isFlanked}
        data-has-hint={content.message.hint !== null}
        data-has-text={hasText}
        data-layout={content.layout}
        data-state={visualState}
      >
        <ActivityBody
          content={content}
          isAlert={visualState === "error"}
          text={text}
          textScrollRef={textScrollRef}
        />
        {isFlanked ? null : submit}
        {isFlanked ? null : dismiss}
      </section>
    </IslandHud>
  );
};
