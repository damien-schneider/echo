import { CHAT_ROLES, type ChatMessage } from "@/features/overlay-chat/chat";
import type { ChatTextContext } from "@/features/overlay-controls/runtime/overlay-windows";
import { shortcutName } from "@/features/shortcuts/shortcut-keys";
import type { OsPlatform } from "@/lib/os";

export interface AnswerInsertion {
  insert: (text: string) => void;
  keys: string;
  label: string;
}

interface AnswerInsertionOptions {
  insert: AnswerInsertion["insert"];
  platform: OsPlatform;
  selected: ChatTextContext | null;
}

/// A paste takes the place of the whole selection: `null` when the model only read its beginning.
export const answerInsertion = ({
  insert,
  platform,
  selected,
}: AnswerInsertionOptions): AnswerInsertion | null => {
  const isReplacing = selected?.source === "selection";
  if (isReplacing && selected.rest !== null) {
    return null;
  }
  return {
    insert,
    keys: shortcutName(
      platform === "mac" ? "command+enter" : "ctrl+enter",
      platform
    ),
    label: isReplacing ? "Replace selection" : "Insert",
  };
};

/// What the keys insert: over a draft they could be meant to send it, so they do nothing.
export const answerForKeys = ({
  input,
  isResponding,
  messages,
}: {
  input: string;
  isResponding: boolean;
  messages: ChatMessage[];
}) => {
  if (isResponding || input.trim() !== "") {
    return null;
  }
  const last = messages.at(-1);
  return last?.role === CHAT_ROLES.assistant && last.content !== ""
    ? last.content
    : null;
};
