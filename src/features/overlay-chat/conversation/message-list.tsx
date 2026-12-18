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
import { useStickToBottom } from "@/features/overlay-chat/conversation/use-stick-to-bottom";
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
const MessageBody = ({
  isStreaming,
  isThinking,
  message,
}: MessageBodyProps) => {
  if (message.role === CHAT_ROLES.user) {
    return <PlainText text={message.content} />;
  }
  if (!message.content) {
    return <PendingAnswer isThinking={isThinking} />;
  }
  return (
    <Suspense fallback={<PlainText text={message.content} />}>
      <AssistantMarkdown isStreaming={isStreaming} text={message.content} />
    </Suspense>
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
  error: ChatNotice | null;
  isResponding: boolean;
  isThinking: boolean;
  messages: ChatMessage[];
}
// A plain element, not a component: AnimatePresence keys its direct children.
const errorRow = (error: NonNullable<MessageListProps["error"]>) => (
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

export const MessageList = ({
  error,
  isResponding,
  isThinking,
  messages,
}: MessageListProps) => {
  const rows = visibleMessages(messages);
  const lastMessage = messages.at(-1);
  const lastUserMessageId =
    messages.filter((message) => message.role === CHAT_ROLES.user).at(-1)?.id ??
    "";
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
              className={cn(
                "min-w-0 break-words leading-relaxed [overflow-wrap:anywhere]",
                message.role === CHAT_ROLES.user
                  ? "echo-chat-question type-body-sm ml-auto w-fit max-w-[82%] text-right text-e-fg-2"
                  : "type-body mr-auto max-w-full py-1 text-e-fg-1"
              )}
              key={message.id}
            >
              <MessageBody
                isStreaming={isResponding && message.id === lastMessage?.id}
                isThinking={isThinking}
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
