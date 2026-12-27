import {
  ChatComposer,
  ChatComposerShell,
  ChatComposerSubmit,
  ChatComposerTextarea,
  ChatComposerToolbar,
  ChatComposerTools,
} from "@ctrl-ui/react/chat-composer";
import { Button } from "@ctrl-ui/react/ui/button";
import { Toggle } from "@ctrl-ui/react/ui/toggle";
import { DotIcon } from "@echo/ui/dot-icon";
import type { MotionValue } from "motion/react";
import { type KeyboardEvent, useEffect, useId, useState } from "react";
import {
  composerHint,
  withDictationPreview,
} from "@/features/overlay-chat/chat";
import {
  type AnswerInsertion,
  answerForKeys,
} from "@/features/overlay-chat/conversation/answer-insertion";
import {
  PROMPT_MENU_ID,
  promptOptionId,
} from "@/features/overlay-chat/prompt-picker/prompt-menu-list";
import type { PromptMenu } from "@/features/overlay-chat/prompt-picker/use-prompt-menu";
import type { ChatDictation } from "@/features/overlay-chat/use-chat-dictation";
import type { ChatSession } from "@/features/overlay-chat/use-chat-session";
import { GlyphSwap } from "@/features/overlay-controls/glyph/glyph-swap";
import { RecordGlyph } from "@/features/overlay-controls/glyph/record-glyph";
import { useFollowLatestText } from "@/features/overlay-controls/use-follow-latest-text";

const DICTATION_LABEL = {
  idle: "Dictate a message",
  recording: "Stop dictating",
  transcribing: "Transcribing…",
} as const;

interface DictateButtonProps {
  dictation: ChatDictation;
  voice: MotionValue<number>;
}

const DictateButton = ({ dictation, voice }: DictateButtonProps) => {
  const [isHovered, setIsHovered] = useState(false);
  const isRecording = dictation.state === "recording";
  return (
    <Button
      aria-label={DICTATION_LABEL[dictation.state]}
      aria-pressed={isRecording}
      className="echo-chat-control echo-chat-action echo-chat-dictate shrink-0"
      disabled={dictation.state === "transcribing"}
      iconOnly
      onClick={dictation.toggle}
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
      size="sm"
      title={DICTATION_LABEL[dictation.state]}
      type="button"
      variant={isRecording ? "surface" : "ghost"}
    >
      <RecordGlyph
        isHovered={isHovered}
        isRecording={isRecording}
        voice={voice}
      />
    </Button>
  );
};

interface MessageComposerProps {
  canSend: boolean;
  chat: ChatSession;
  insertion: AnswerInsertion | null;
  menu: PromptMenu;
  placeholder: string;
  voice: MotionValue<number>;
}

const ThinkToggle = ({
  mode,
}: {
  mode: NonNullable<MessageComposerProps["chat"]["thinkingMode"]>;
}) => (
  <Toggle
    className="echo-chat-control echo-chat-think"
    onPressedChange={mode.setSelected}
    pressed={mode.selected}
    size="sm"
    variant="ghost"
  >
    <DotIcon name="sparkle" />
    Think
  </Toggle>
);

const insertsAnswer = (event: KeyboardEvent) =>
  event.key === "Enter" && (event.metaKey || event.ctrlKey);

export const MessageComposer = ({
  canSend,
  chat,
  insertion,
  menu,
  placeholder,
  voice,
}: MessageComposerProps) => {
  const { inputRef, thinkingMode } = chat;
  const hintId = useId();
  useEffect(() => {
    inputRef.current?.focus();
  }, [inputRef]);
  useFollowLatestText(chat.dictation.preview, inputRef);
  const insertable = answerForKeys(chat);
  const highlighted = menu.isOpen ? menu.visible.at(menu.highlight) : undefined;
  const submitGlyph = (
    <GlyphSwap glyph={chat.isResponding ? "stop" : "send"}>
      {chat.isResponding ? <DotIcon name="stop" /> : <DotIcon name="send" />}
    </GlyphSwap>
  );
  return (
    <ChatComposer
      className="echo-chat-composer mt-auto shrink-0"
      density="compact"
      onSubmit={() => {
        if (canSend) {
          chat.send();
        }
      }}
      onValueChange={menu.onInput}
      state={chat.isResponding ? "submitting" : "idle"}
      value={withDictationPreview(chat.input, chat.dictation.preview)}
    >
      <ChatComposerShell>
        <ChatComposerTextarea
          aria-activedescendant={
            highlighted ? promptOptionId(highlighted.value) : undefined
          }
          aria-autocomplete="list"
          aria-controls={menu.isOpen ? PROMPT_MENU_ID : undefined}
          aria-describedby={hintId}
          aria-haspopup="listbox"
          className="max-h-28 min-h-8"
          onKeyDown={(event) => {
            menu.onKeyDown(event);
            if (insertsAnswer(event) && insertion && insertable) {
              event.preventDefault();
              insertion.insert(insertable);
            }
            if (
              event.key === "ArrowUp" &&
              !menu.isOpen &&
              chat.editLastQuestion
            ) {
              event.preventDefault();
              chat.editLastQuestion();
            }
          }}
          placeholder={placeholder}
          readOnly={chat.dictation.state !== "idle"}
          ref={chat.inputRef}
          rows={1}
        />
        <ChatComposerToolbar>
          <ChatComposerTools>
            <span
              className="type-hint min-w-0 flex-1 truncate text-e-fg-3"
              id={hintId}
            >
              {composerHint({
                canUseTools: chat.canUseTools,
                hasInput: chat.input.trim().length > 0,
                isMenuOpen: menu.isOpen,
              })}
            </span>
            {thinkingMode && <ThinkToggle mode={thinkingMode} />}
          </ChatComposerTools>
          <DictateButton dictation={chat.dictation} voice={voice} />
          <ChatComposerSubmit
            aria-label="Send"
            className="echo-chat-control echo-chat-action echo-chat-send shrink-0"
            disabled={!(chat.isResponding || canSend)}
            iconOnly
            onStop={chat.stop}
            size="sm"
            stopIcon={submitGlyph}
            variant="solid"
          >
            {submitGlyph}
          </ChatComposerSubmit>
        </ChatComposerToolbar>
      </ChatComposerShell>
    </ChatComposer>
  );
};
