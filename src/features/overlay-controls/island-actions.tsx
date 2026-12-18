import { Button } from "@ctrl-ui/react/ui/button";
import { type MotionValue, m, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { DotIcon } from "@/components/ui/dot-icon";
import { RecordGlyph } from "@/features/overlay-controls/glyph/record-glyph";
import type { IslandActionState } from "@/features/overlay-controls/recording-overlay-state";
import { useShortcutKeys } from "@/features/shortcuts/use-shortcut-names";
import { useFollowSettings } from "@/stores/settings-store";

interface IslandActionsProps {
  actionState: IslandActionState;
  isHovered: boolean;
  isVisible: boolean;
  onChat: () => void;
  onOpenSettings: () => void;
  onPolish: () => void;
  onRecord: () => void;
  orientation: "horizontal" | "vertical";
  voice: MotionValue<number>;
}
const actionClassName = "echo-island-action p-0";

/// "Polish selected text (⌥ 1)" once settings name the keys; the bare action until then.
const withKeys = (title: string, keys: string[]) =>
  keys.length > 0 ? `${title} (${keys.join(" ")})` : title;

const useActionTitles = (recordLabel: string) => {
  useFollowSettings();
  return {
    chat: withKeys("Open Echo chat", useShortcutKeys("chat")),
    polish: withKeys("Polish selected text", useShortcutKeys("polish")),
    record: withKeys(recordLabel, useShortcutKeys("transcribe")),
  };
};
const ACTION_TOOLBAR_VARIANTS = {
  hidden: {
    transition: { staggerChildren: 0.02, staggerDirection: -1 },
  },
  visible: {
    transition: { staggerChildren: 0.02 },
  },
} as const;
const ACTION_ITEM_VARIANTS = {
  hidden: {
    filter: "blur(2px)",
    opacity: 0,
    transition: { duration: 0.12, ease: [0.4, 0, 1, 1] },
  },
  visible: {
    filter: "blur(0px)",
    opacity: 1,
    transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] },
  },
} as const;
interface IslandActionButtonProps {
  disabled: boolean;
  icon: ReactNode;
  isActive?: boolean;
  label: string;
  onAction: () => void;
  title: string;
}
const IslandActionButton = ({
  disabled,
  icon,
  isActive = false,
  label,
  onAction,
  title,
}: IslandActionButtonProps) => (
  <m.div className="echo-island-action-item" variants={ACTION_ITEM_VARIANTS}>
    <Button
      aria-label={label}
      aria-pressed={isActive || undefined}
      className={actionClassName}
      data-active={isActive}
      disabled={disabled}
      iconOnly
      onClick={onAction}
      size="sm"
      title={title}
      variant="ghost"
    >
      {icon}
    </Button>
  </m.div>
);
export const IslandActions = ({
  actionState,
  isHovered,
  isVisible,
  onChat,
  onOpenSettings,
  onPolish,
  onRecord,
  orientation,
  voice,
}: IslandActionsProps) => {
  const reduceMotion = useReducedMotion();
  const isRecording = actionState === "recording";
  const recordLabel = isRecording ? "Stop recording" : "Start recording";
  const titles = useActionTitles(recordLabel);
  return (
    <m.div
      animate={isVisible ? "visible" : "hidden"}
      aria-label="Echo actions"
      aria-orientation={orientation}
      className="echo-island-action-toolbar"
      data-orientation={orientation}
      exit="hidden"
      initial={reduceMotion ? false : "hidden"}
      role="toolbar"
      variants={ACTION_TOOLBAR_VARIANTS}
    >
      <IslandActionButton
        disabled={actionState === "busy"}
        icon={
          <RecordGlyph
            isHovered={isHovered}
            isRecording={isRecording}
            voice={voice}
          />
        }
        isActive={isRecording}
        label={recordLabel}
        onAction={onRecord}
        title={titles.record}
      />
      <IslandActionButton
        disabled={actionState !== "idle"}
        icon={<DotIcon name="chat" />}
        label="Open Echo chat"
        onAction={onChat}
        title={titles.chat}
      />
      <IslandActionButton
        disabled={actionState !== "idle"}
        icon={<DotIcon name="wand" />}
        label="Polish selected text"
        onAction={onPolish}
        title={titles.polish}
      />
      {orientation === "horizontal" ? (
        <m.span
          aria-hidden="true"
          className="echo-island-action-divider"
          variants={ACTION_ITEM_VARIANTS}
        />
      ) : null}
      <IslandActionButton
        disabled={false}
        icon={<DotIcon name="gear" />}
        label="Open Echo settings"
        onAction={onOpenSettings}
        title="Open Echo settings"
      />
    </m.div>
  );
};
