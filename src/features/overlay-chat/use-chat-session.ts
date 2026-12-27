import { type RefObject, useEffect, useEffectEvent, useRef } from "react";
import {
  type ChatMessage,
  type ChatNotice,
  type ChatPrompt,
  withDictatedText,
} from "@/features/overlay-chat/chat";
import {
  type PastChat,
  readPastChat,
} from "@/features/overlay-chat/past/past-chats";
import { usePromptAutoRun } from "@/features/overlay-chat/prompt-picker/use-prompt-auto-run";
import type { MenuChoice } from "@/features/overlay-chat/prompt-picker/use-prompt-menu";
import {
  type ChatSessionChange,
  changeChatDictation,
  changeChatSession,
  chatEdgeFor,
  chatSessionFor,
  chooseThinking,
  hearChatDictation,
  holdChatSession,
  pendingQuestionIsDue,
  restartChatSession,
  useChatSessionStore,
} from "@/features/overlay-chat/session/chat-session-store";
import { sendChatTurn } from "@/features/overlay-chat/session/chat-turn";
import {
  canRetry,
  editedSession,
  lastTurn,
  typedSession,
} from "@/features/overlay-chat/session/last-turn";
import { toolChoices } from "@/features/overlay-chat/tools/tool-choices";
import {
  type ChatDictation,
  useChatDictation,
} from "@/features/overlay-chat/use-chat-dictation";
import type {
  ChatContextEvent,
  ChatTextContext,
} from "@/features/overlay-controls/runtime/overlay-windows";
import type { PolishStatus } from "@/lib/types";
import { useSettingOrDefault } from "@/stores/settings-store";

interface ChatSessionOptions {
  context: ChatTextContext | null;
  contextState: ChatContextEvent["state"];
  generation: number;
  isPromptReady: boolean;
  modelStatus: PolishStatus;
  prompt: ChatPrompt | null;
}

export interface ChatSession {
  canUseTools: boolean;
  /// What the chat is about: the current text, or the one a past chat was about.
  context: ChatTextContext | null;
  contextState: ChatContextEvent["state"];
  dictation: ChatDictation;
  /// `null` when there is no typed question to edit, or a draft it would replace.
  editLastQuestion: (() => void) | null;
  error: ChatNotice | null;
  firstReadId: string | null;
  input: string;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  isPastChatsOpen: boolean;
  isResponding: boolean;
  isThinking: boolean;
  messages: ChatMessage[];
  prompt: ChatPrompt | null;
  reopen: (chat: PastChat) => Promise<void>;
  restart: () => void;
  /// `null` while answering, and when asking again would do something twice.
  retry: (() => void) | null;
  send: () => void;
  setInput: (value: string) => void;
  setPastChatsOpen: (isOpen: boolean) => void;
  showError: (title: string) => void;
  /// Asks nothing by itself: the active prompt already ran on this text.
  startNew: () => void;
  stop: () => void;
  thinkingMode: {
    selected: boolean;
    setSelected: (selected: boolean) => void;
  } | null;
  tools: MenuChoice[];
}

/// Whatever covers the chat keeps its session alive; the last surface to leave ends it.
export const useChatSessionHold = (generation: number | null) => {
  useEffect(
    () => (generation === null ? undefined : holdChatSession(generation)),
    [generation]
  );
};

export const useChatEdge = (
  generation: number | null,
  modelState: PolishStatus["state"]
) =>
  useChatSessionStore((store) =>
    generation === null ? null : chatEdgeFor({ generation, modelState, store })
  );

const useSessionDictation = (generation: number) => {
  const state = useChatSessionStore((store) => store.dictation);
  const preview = useChatSessionStore((store) => store.dictationPreview);
  return useChatDictation({
    onDictated: (dictated) =>
      changeChatSession(generation, (current) => ({
        input: withDictatedText(current.input, dictated.text),
        isQuestionPending: dictated.handover === "ask",
      })),
    onError: (error) => changeChatSession(generation, () => ({ error })),
    onHeard: hearChatDictation,
    onStateChange: changeChatDictation,
    preview,
    state,
  });
};

const usePendingQuestion = (isDue: boolean, ask: () => void) => {
  const askPendingQuestion = useEffectEvent(ask);
  useEffect(() => {
    if (isDue) {
      askPendingQuestion();
    }
  }, [isDue]);
};

export const useChatSession = ({
  context: currentContext,
  contextState: currentContextState,
  generation,
  isPromptReady,
  modelStatus,
  prompt: currentPrompt,
}: ChatSessionOptions): ChatSession => {
  const session = useChatSessionStore((store) =>
    chatSessionFor(store, generation)
  );
  const { context, contextState, prompt } = session.reopened
    ? { ...session.reopened, contextState: "ready" as const }
    : {
        context: currentContext,
        contextState: currentContextState,
        prompt: currentPrompt,
      };
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { model, state: modelState } = modelStatus;
  const thinking = useChatSessionStore((store) => store.thinking);
  const change = (next: ChatSessionChange) =>
    changeChatSession(generation, next);
  const sendTurn = (question: string | null, before?: ChatMessage[]) =>
    sendChatTurn({
      before,
      context,
      generation,
      modelStatus,
      prompt,
      question,
    });
  const dictation = useSessionDictation(generation);
  usePromptAutoRun({
    canRun: !session.isQuestionPending && session.messages.length === 0,
    context,
    disarm: () => change(() => ({ isPromptRunArmed: false })),
    isArmed: session.isPromptRunArmed,
    isSettled:
      contextState !== "loading" && isPromptReady && modelState === "ready",
    prompt,
    run: () => sendTurn(null),
  });
  usePendingQuestion(
    pendingQuestionIsDue({ contextState, modelState, session }),
    () => sendTurn(session.input)
  );
  const opensApps = !useSettingOrDefault("disabled_tool_packs").includes(
    "computer"
  );
  const ownToolPacks = useSettingOrDefault("own_tool_packs");
  const isResponding = session.request !== null;
  const edited = isResponding ? null : editedSession(session);
  const last = isResponding ? null : lastTurn(session.messages);
  return {
    canUseTools: model?.supports_voice_commands === true && opensApps,
    context,
    contextState,
    dictation,
    editLastQuestion:
      edited &&
      (() => {
        change(() => edited);
        inputRef.current?.focus();
      }),
    error: session.error,
    firstReadId: session.firstReadId,
    input: session.input,
    inputRef,
    isPastChatsOpen: session.isPastChatsOpen,
    isResponding,
    isThinking: session.request?.thinking === true,
    messages: session.messages,
    prompt,
    reopen: async (chat) =>
      restartChatSession(generation, await readPastChat(chat)),
    restart: () => restartChatSession(generation),
    retry:
      last !== null && canRetry(session.messages)
        ? () => {
            sendTurn(last.question, last.before);
          }
        : null,
    send: () => {
      sendTurn(session.input);
    },
    setInput: (input) => change((current) => typedSession(current, input)),
    setPastChatsOpen: (isPastChatsOpen) => change(() => ({ isPastChatsOpen })),
    showError: (title) => change(() => ({ error: { title } })),
    startNew: () => restartChatSession(generation, { isPromptRunArmed: false }),
    stop: () => session.request?.controller.abort(),
    tools: toolChoices(ownToolPacks, context !== null).map((tool) => ({
      ...tool,
      choose: () =>
        change(() => ({
          input: tool.message,
          isQuestionPending: tool.sendsAtOnce,
        })),
    })),
    thinkingMode: model?.supports_thinking
      ? { selected: thinking, setSelected: chooseThinking }
      : null,
  };
};
