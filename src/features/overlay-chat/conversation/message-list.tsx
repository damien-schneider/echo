import { cn } from "@ctrl-ui/react/lib/cn";
import { ScrollArea } from "@ctrl-ui/react/ui/scroll-area";
import { AnimatePresence, m } from "motion/react";
import { lazy, type ReactNode, Suspense } from "react";
import {
  CHAT_ROLES,
  type ChatMessage,
  type ChatNotice,
  visibleMessages,
} from "@/features/overlay-chat/chat";
import {
  type AnswerInsertion,
  answerForKeys,
} from "@/features/overlay-chat/conversation/answer-insertion";
import {
  AnswerActions,
  EditQuestionAction,
} from "@/features/overlay-chat/conversation/message-actions";
import { useStickToBottom } from "@/features/overlay-chat/conversation/use-stick-to-bottom";
import { isWholeAnswer } from "@/features/overlay-chat/tools/chat-tools";
import { ToolSteps } from "@/features/overlay-chat/tools/tool-steps";
import type { ChatSession } from "@/features/overlay-chat/use-chat-session";
import { PendingDots } from "@/features/overlay-notification/activity/pending-dots";

const AssistantMarkdown = lazy(async () => ({
  default: (
    await import("@/features/overlay-chat/conversation/assistant-markdown")
  ).AssistantMarkdown,
}));
const MESSAGE_ENTRANCE = {
  animate: { filter: "blur(0px)", opacity: 1 },
  initial: { filter: "blur(4px)", opacity: 0 },
  transition: { duration: 0.2, ease: [0.22, 1, 0.36, 1] },
} as const;
const PlainText = ({ text }: { text: string }) => (
  <span
    className="cursor-text select-text whitespace-pre-wrap"
    data-component="chat-message-text"
  >
    {text}
  </span>
);
const PendingAnswer = ({ isThinking }: { isThinking: boolean }) => (
  <output className="type-row-label flex items-center gap-2.5 font-normal text-e-fg-2">
    <PendingDots />
    <span className="echo-chat-shimmer shimmer-text">
      {isThinking ? "Thinking…" : "Answering…"}
    </span>
  </output>
);
interface MessageBodyProps {
  isStreaming: boolean;
  isThinking: boolean;
  message: ChatMessage;
}
const AnswerText = ({ isStreaming, isThinking, message }: MessageBodyProps) => {
  if (message.content) {
    return (
      <Suspense fallback={<PlainText text={message.content} />}>
        <AssistantMarkdown isStreaming={isStreaming} text={message.content} />
      </Suspense>
    );
  }
  return isStreaming && !isWholeAnswer(message.steps ?? []) ? (
    <PendingAnswer isThinking={isThinking} />
  ) : null;
};
const MessageBody = (props: MessageBodyProps) => {
  const { content, role, steps } = props.message;
  if (role === CHAT_ROLES.user) {
    return <PlainText text={content} />;
  }
  return (
    <div className="flex flex-col gap-2">
      {steps ? <ToolSteps steps={steps} /> : null}
      <AnswerText {...props} />
    </div>
  );
};
interface EnteringRowProps {
  chatRole?: ChatMessage["role"];
  children: ReactNode;
  className: string;
}
const EnteringRow = ({ chatRole, children, className }: EnteringRowProps) => (
  <m.div {...MESSAGE_ENTRANCE} className={className} data-chat-role={chatRole}>
    {children}
  </m.div>
);
interface MessageListProps {
  chat: ChatSession;
  insertion: AnswerInsertion | null;
}
// A plain element, not a component: AnimatePresence keys its direct children.
const errorRow = (error: ChatNotice) => (
  <EnteringRow
    className="flex flex-col gap-1 break-words [overflow-wrap:anywhere]"
    key="error"
  >
    <p className="type-label text-e-fg-1">{error.title}</p>
    {error.detail ? (
      <p className="type-key text-e-fg-3">{error.detail}</p>
    ) : null}
  </EnteringRow>
);

const rowClass = (role: ChatMessage["role"]) =>
  cn(
    "group/turn min-w-0 break-words leading-relaxed [overflow-wrap:anywhere]",
    role === CHAT_ROLES.user
      ? "echo-chat-question type-body-sm ml-auto w-fit max-w-[82%] text-right text-e-fg-2"
      : "type-body mr-auto max-w-full py-1 text-e-fg-1"
  );

interface MessageActionsProps {
  chat: ChatSession;
  insertion: AnswerInsertion | null;
  isLastTurn: boolean;
  message: ChatMessage;
}

const MessageActions = ({
  chat,
  insertion,
  isLastTurn,
  message,
}: MessageActionsProps) => {
  if (isLastTurn && chat.isResponding) {
    return null;
  }
  if (message.role === CHAT_ROLES.assistant) {
    return (
      <AnswerActions
        insertion={insertion}
        insertsByKeys={isLastTurn && answerForKeys(chat) !== null}
        onError={chat.showError}
        retry={isLastTurn ? chat.retry : null}
        text={message.content}
      />
    );
  }
  return isLastTurn && chat.editLastQuestion ? (
    <EditQuestionAction onEdit={chat.editLastQuestion} />
  ) : null;
};

/// The model silently forgetting the start would read as Echo losing the thread.
const LeftOutLine = () => (
  <p className="type-row-desc mb-3 border-e-line border-t pt-2 text-e-fg-3">
    This chat got long. Echo no longer reads what’s above.
  </p>
);

export const MessageList = ({ chat, insertion }: MessageListProps) => {
  const { error, firstReadId, isResponding, isThinking, messages } = chat;
  const rows = visibleMessages(messages);
  const lastMessage = messages.at(-1);
  const lastUserMessageId =
    messages.findLast((message) => message.role === CHAT_ROLES.user)?.id ?? "";
  const { contentRef, viewportRef } = useStickToBottom(lastUserMessageId);
  return (
    <ScrollArea
      className={cn("min-h-0", rows.length === 0 && !error && "hidden")}
      lockAxis="x"
      mask={true}
      viewportClassName="h-auto min-h-0 select-none pr-2"
      viewportProps={{ "data-slot": "scroll-area-viewport" }}
      viewportRef={viewportRef}
    >
      <div className="space-y-3" ref={contentRef}>
        <AnimatePresence initial={false}>
          {rows.map((message) => (
            <EnteringRow
              chatRole={message.role}
              className={rowClass(message.role)}
              key={message.id}
            >
              {message.id === firstReadId ? <LeftOutLine /> : null}
              <MessageBody
                isStreaming={isResponding && message.id === lastMessage?.id}
                isThinking={isThinking}
                message={message}
              />
              <MessageActions
                chat={chat}
                insertion={insertion}
                isLastTurn={
                  message.id === lastMessage?.id ||
                  message.id === lastUserMessageId
                }
                message={message}
              />
            </EnteringRow>
          ))}
          {error ? errorRow(error) : null}
        </AnimatePresence>
      </div>
    </ScrollArea>
  );
};
