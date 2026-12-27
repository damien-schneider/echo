import { Button } from "@ctrl-ui/react/ui/button";
import type { DotGlyphName } from "@echo/ui/dot-glyphs";
import { DotIcon } from "@echo/ui/dot-icon";
import type { MotionValue } from "motion/react";
import type { ReactNode } from "react";
import {
  type BundledChatModel,
  BundledModelSetup,
  ChatReference,
} from "@/features/overlay-chat/chat-context";
import type { AnswerInsertion } from "@/features/overlay-chat/conversation/answer-insertion";
import { MessageComposer } from "@/features/overlay-chat/conversation/message-composer";
import { MessageList } from "@/features/overlay-chat/conversation/message-list";
import { useAnswerInsertion } from "@/features/overlay-chat/conversation/use-answer-insertion";
import { PastChatsList } from "@/features/overlay-chat/past/past-chats-list";
import {
  PROMPT_MENU_ID,
  PromptMenuList,
} from "@/features/overlay-chat/prompt-picker/prompt-menu-list";
import { useChatPrompt } from "@/features/overlay-chat/prompt-picker/use-chat-prompt";
import {
  type PromptMenu,
  usePromptMenu,
} from "@/features/overlay-chat/prompt-picker/use-prompt-menu";
import {
  type ChatSession,
  useChatSession,
} from "@/features/overlay-chat/use-chat-session";
import { IslandHud } from "@/features/overlay-controls/island-hud";
import type {
  ChatContextEvent,
  ChatTextContext,
} from "@/features/overlay-controls/runtime/overlay-windows";
import {
  choiceFromPromptRef,
  PROMPT_SURFACES,
} from "@/features/prompts/prompt-surfaces";
import "@/features/overlay-chat/chat-panel.css";

interface ChatPanelProps {
  bundledModel: BundledChatModel;
  context: ChatTextContext | null;
  contextState: ChatContextEvent["state"];
  generation: number;
  hasFlanks: boolean;
  onClose: () => void;
  onRequestAccessibility: () => Promise<void>;
  voice: MotionValue<number>;
}
const ChatPromptPill = ({
  label,
  menu,
}: {
  label: string;
  menu: PromptMenu;
}) => (
  <Button
    aria-controls={menu.isOpen ? PROMPT_MENU_ID : undefined}
    aria-expanded={menu.isOpen}
    aria-haspopup="listbox"
    className="echo-chat-control echo-chat-pill shrink-0"
    onClick={menu.toggle}
    onMouseDown={(event) => event.preventDefault()}
    size="sm"
    title="Choose a prompt"
    type="button"
    variant="ghost"
  >
    {label}
    <DotIcon name="chevron-down" size={12} />
  </Button>
);
interface HeaderButtonProps {
  expanded?: boolean;
  glyph: DotGlyphName;
  label: string;
  onClick: () => void;
}
const HeaderButton = ({
  expanded,
  glyph,
  label,
  onClick,
}: HeaderButtonProps) => (
  <Button
    aria-expanded={expanded}
    aria-label={label}
    className="echo-chat-control echo-chat-close shrink-0"
    iconOnly
    onClick={onClick}
    size="sm"
    title={label}
    type="button"
    variant="ghost"
  >
    <DotIcon name={glyph} />
  </Button>
);
const ChatHeaderEnd = ({
  modelName,
  onClose,
}: {
  modelName?: string;
  onClose: () => void;
}) => (
  <div className="flex min-w-0 items-center gap-2">
    {modelName ? (
      <p
        className="echo-chat-model truncate"
        title="Language model answering in Chat"
      >
        <span className="sr-only">Answering with </span>
        {modelName}
        <span aria-hidden="true">, private on this device</span>
      </p>
    ) : null}
    <HeaderButton glyph="close" label="Close chat" onClick={onClose} />
  </div>
);
interface ChatPanelShellProps {
  children: ReactNode;
  hasFlanks: boolean;
  leftFlank: ReactNode;
  modelName?: string;
  onClose: () => void;
}
const ChatPanelShell = ({
  children,
  hasFlanks,
  leftFlank,
  modelName,
  onClose,
}: ChatPanelShellProps) => (
  <IslandHud
    bodyClassName="flex max-h-96 min-w-0 flex-1 flex-col gap-3"
    className="echo-island-chat min-h-0 min-w-0 max-w-full"
    hasFlanks={hasFlanks}
    layout="chat"
    leftFlank={leftFlank}
    rightFlank={<ChatHeaderEnd modelName={modelName} onClose={onClose} />}
  >
    {children}
  </IslandHud>
);
const closePastChats = (chat: ChatSession) => {
  chat.setPastChatsOpen(false);
  chat.inputRef.current?.focus();
};
const ChatHeaderStart = ({
  chat,
  menu,
}: {
  chat: ChatSession;
  menu: PromptMenu;
}) => (
  <div className="flex min-w-0 items-center gap-0.5">
    <ChatPromptPill
      label={chat.prompt?.name ?? PROMPT_SURFACES.chat.emptyLabel}
      menu={menu}
    />
    <HeaderButton
      expanded={chat.isPastChatsOpen}
      glyph="history"
      label="Past chats"
      onClick={() =>
        chat.isPastChatsOpen
          ? closePastChats(chat)
          : chat.setPastChatsOpen(true)
      }
    />
    {chat.messages.length > 0 ? (
      <HeaderButton
        glyph="plus"
        label="New chat"
        onClick={() => {
          chat.startNew();
          chat.inputRef.current?.focus();
        }}
      />
    ) : null}
  </div>
);
interface ChatPanelContentProps {
  bundledModel: BundledChatModel;
  chat: ChatSession;
  insertion: AnswerInsertion | null;
  menu: PromptMenu;
  onRequestAccessibility: () => Promise<void>;
  voice: MotionValue<number>;
}
const composerPlaceholder = ({
  context,
  prompt,
}: Pick<ChatSession, "context" | "prompt">) => {
  if (prompt) {
    return `${prompt.name}…`;
  }
  return context ? "Ask about this text" : "Ask anything";
};
const ChatPanelContent = ({
  bundledModel,
  chat,
  insertion,
  menu,
  onRequestAccessibility,
  voice,
}: ChatPanelContentProps) => (
  <>
    {chat.isPastChatsOpen ? (
      <PastChatsList
        onClose={() => closePastChats(chat)}
        onOpen={async (past) => {
          await chat.reopen(past);
          chat.inputRef.current?.focus();
        }}
      />
    ) : (
      <>
        <ChatReference
          context={chat.context}
          onRequestAccessibility={onRequestAccessibility}
          state={chat.contextState}
        />
        <BundledModelSetup model={bundledModel} />
        <MessageList chat={chat} insertion={insertion} />
      </>
    )}
    <PromptMenuList menu={menu} />
    <MessageComposer
      canSend={
        bundledModel.status.state === "ready" && chat.contextState !== "loading"
      }
      chat={chat}
      insertion={chat.isPastChatsOpen ? null : insertion}
      menu={menu}
      placeholder={composerPlaceholder(chat)}
      voice={voice}
    />
  </>
);
interface PromptedChatOptions {
  context: ChatTextContext | null;
  contextState: ChatContextEvent["state"];
  generation: number;
  modelStatus: BundledChatModel["status"];
}
/// Switching prompt starts over, keeping the composer draft.
const usePromptedChat = (options: PromptedChatOptions) => {
  const chatPrompt = useChatPrompt();
  const chat = useChatSession({
    ...options,
    isPromptReady: chatPrompt.isReady,
    prompt: chatPrompt.prompt,
  });
  const menu = usePromptMenu({
    activeChoice: choiceFromPromptRef(chat.prompt?.id),
    choices: chatPrompt.choices,
    input: chat.input,
    inputRef: chat.inputRef,
    onChoosePrompt: (choice) => {
      chat.restart();
      chatPrompt
        .choose(choice)
        .catch(() =>
          chat.showError(
            "Couldn’t remember this prompt for next time. Try again."
          )
        );
    },
    setInput: chat.setInput,
    tools: chat.tools,
  });
  return { chat, menu };
};
export const ChatPanel = ({
  bundledModel,
  context,
  contextState,
  generation,
  hasFlanks,
  onClose,
  onRequestAccessibility,
  voice,
}: ChatPanelProps) => {
  const { chat, menu } = usePromptedChat({
    context,
    contextState,
    generation,
    modelStatus: bundledModel.status,
  });
  const insertion = useAnswerInsertion(context, onClose);
  return (
    <ChatPanelShell
      hasFlanks={hasFlanks}
      leftFlank={<ChatHeaderStart chat={chat} menu={menu} />}
      // the setup row names a model still on its way; the head tags only the one answering
      modelName={
        bundledModel.status.state === "ready"
          ? bundledModel.status.model?.name
          : undefined
      }
      onClose={onClose}
    >
      <ChatPanelContent
        bundledModel={bundledModel}
        chat={chat}
        insertion={insertion}
        menu={menu}
        onRequestAccessibility={onRequestAccessibility}
        voice={voice}
      />
    </ChatPanelShell>
  );
};
