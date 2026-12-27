import { CHAT_ROLES, type ChatMessage } from "@/features/overlay-chat/chat";

interface LastTurn {
  before: ChatMessage[];
  /// `null` when the active prompt ran by itself.
  question: string | null;
}

export const lastTurn = (messages: ChatMessage[]): LastTurn | null => {
  const asked = messages.findLastIndex(
    (message) => message.role === CHAT_ROLES.user
  );
  const question = messages[asked];
  if (!question) {
    return null;
  }
  return {
    before: messages.slice(0, asked),
    question: question.hidden ? null : question.content,
  };
};

/// Asking again would save the note, or open the app, a second time.
export const canRetry = (messages: ChatMessage[]) =>
  !(messages.at(-1)?.steps ?? []).some(
    (step) => step.succeeded && step.findings === null
  );

export const editedSession = ({
  input,
  messages,
}: {
  input: string;
  messages: ChatMessage[];
}) => {
  const turn = lastTurn(messages);
  if (input !== "" || turn === null || turn.question === null) {
    return null;
  }
  return {
    edited: messages,
    error: null,
    input: turn.question,
    messages: turn.before,
  };
};

/// Emptying the box gives up on the edit; a typed handover is a draft again and waits for the user.
export const typedSession = (
  { edited }: { edited: ChatMessage[] | null },
  input: string
) => ({
  input,
  isQuestionPending: false,
  ...(input === "" && edited ? { edited: null, messages: edited } : {}),
});
