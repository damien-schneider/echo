import { create } from "zustand";
import {
  type ChatMessage,
  type ChatNotice,
  type ChatPrompt,
  dropEmptyAssistantTurn,
  withoutUnansweredTurn,
  withPendingTurn,
  withPromptRun,
} from "@/features/overlay-chat/chat";
import type { IslandEdge } from "@/features/overlay-controls/recording-overlay-state";
import type {
  ChatContextEvent,
  ChatTextContext,
} from "@/features/overlay-controls/runtime/overlay-windows";
import type { PolishStatus } from "@/lib/types";

export type ChatDictationState = "idle" | "recording" | "transcribing";

interface ChatSessionState {
  /// The chat before its last question went back to the message box.
  edited: ChatMessage[] | null;
  error: ChatNotice | null;
  /// The oldest message the model still read; `null` when it read them all.
  firstReadId: string | null;
  input: string;
  isPastChatsOpen: boolean;
  isPromptRunArmed: boolean;
  isQuestionPending: boolean;
  messages: ChatMessage[];
  /// A past chat keeps its own text and prompt, whatever is selected and chosen now.
  reopened: {
    context: ChatTextContext | null;
    prompt: ChatPrompt | null;
  } | null;
  request: ChatRequestHandle | null;
  /// `null` until the first answer is kept in the past chats.
  saved: { id: number; title: string } | null;
}

const FRESH_CONVERSATION = {
  edited: null,
  error: null,
  firstReadId: null,
  isPastChatsOpen: false,
  isPromptRunArmed: true,
  isQuestionPending: false,
  messages: [],
  reopened: null,
  request: null,
  saved: null,
} satisfies Partial<ChatSessionState>;

const FRESH_CHAT_SESSION: ChatSessionState = {
  ...FRESH_CONVERSATION,
  input: "",
};

/// One microphone per window: dictation outlives the chat it started in. Think likewise stays on until turned off.
interface ChatSessionStore {
  dictation: ChatDictationState;
  dictationPreview: string;
  open: { generation: number; session: ChatSessionState } | null;
  thinking: boolean;
}

export const useChatSessionStore = create<ChatSessionStore>(() => ({
  dictation: "idle",
  dictationPreview: "",
  open: null,
  thinking: false,
}));

export const chooseThinking = (thinking: boolean) =>
  useChatSessionStore.setState({ thinking });

/// Heard words belong to one dictation: they outlast the stop while the transcript is made, never the next start.
export const changeChatDictation = (dictation: ChatDictationState) =>
  useChatSessionStore.setState((store) => ({
    dictation,
    dictationPreview:
      dictation === "transcribing" ? store.dictationPreview : "",
  }));

/// The microphone may be dictating elsewhere; only the chat's own dictation previews here.
export const hearChatDictation = (preview: string) =>
  useChatSessionStore.setState((store) =>
    store.dictation === "idle" ? store : { dictationPreview: preview }
  );

/// Keyed by the chat request, so a panel that remounts finds its conversation and a new chat starts empty.
export const chatSessionFor = (
  store: ChatSessionStore,
  generation: number
): ChatSessionState =>
  store.open?.generation === generation
    ? store.open.session
    : FRESH_CHAT_SESSION;

export type ChatSessionChange = (
  session: ChatSessionState
) => Partial<ChatSessionState>;

/// Stops the answer being written; its request still holds the chat it was for.
const leaveChat = (session: ChatSessionState) => {
  if (session.request) {
    session.request.left = session;
    session.request.controller.abort();
  }
};

/// A newer chat replaces the open one and stops its stream; an older chat can no longer write.
export const changeChatSession = (
  generation: number,
  change: ChatSessionChange
) => {
  const store = useChatSessionStore.getState();
  if (store.open !== null && generation < store.open.generation) {
    return;
  }
  if (store.open !== null && generation > store.open.generation) {
    leaveChat(store.open.session);
  }
  const session = chatSessionFor(store, generation);
  useChatSessionStore.setState({
    open: { generation, session: { ...session, ...change(session) } },
  });
};

/// Starts over, or goes on from a past chat, keeping the composer draft.
export const restartChatSession = (
  generation: number,
  from: Partial<ChatSessionState> = {}
) => {
  leaveChat(chatSessionFor(useChatSessionStore.getState(), generation));
  changeChatSession(generation, () => ({ ...FRESH_CONVERSATION, ...from }));
};

export interface ChatRequestHandle {
  controller: AbortController;
  generation: number;
  /// The chat as it stood when the user left it before the answer ended.
  left: ChatSessionState | null;
  thinking: boolean;
}

export const sessionOfRequest = (handle: ChatRequestHandle) => {
  const { open } = useChatSessionStore.getState();
  return open?.session.request === handle ? open.session : handle.left;
};

/// A request writes to the chat it was asked in, never to what replaced it on screen.
export const changeChatSessionFromRequest = (
  handle: ChatRequestHandle,
  change: ChatSessionChange
) => {
  if (handle.left) {
    handle.left = { ...handle.left, ...change(handle.left) };
  } else if (sessionOfRequest(handle)) {
    changeChatSession(handle.generation, change);
  }
};

const sessionHolders = new Map<number, number>();

const closeUnheldChatSession = (generation: number) => {
  const { open } = useChatSessionStore.getState();
  if (sessionHolders.has(generation) || open?.generation !== generation) {
    return;
  }
  leaveChat(open.session);
  useChatSessionStore.setState({ open: null });
};

/// Every surface showing a chat request holds its session; the last one to leave ends it.
export const holdChatSession = (generation: number) => {
  sessionHolders.set(generation, (sessionHolders.get(generation) ?? 0) + 1);
  return () => {
    const remaining = (sessionHolders.get(generation) ?? 1) - 1;
    if (remaining > 0) {
      sessionHolders.set(generation, remaining);
      return;
    }
    sessionHolders.delete(generation);
    // an outgoing surface may release before its replacement holds
    queueMicrotask(() => closeUnheldChatSession(generation));
  };
};

interface StartedTurn {
  assistantId: string;
  /// `null` runs the active prompt on the reference instead of asking.
  question: string | null;
  request: ChatRequestHandle;
}

export const startedTurn = (
  session: ChatSessionState,
  turn: StartedTurn
): ChatSessionState => {
  const started = {
    ...session,
    edited: null,
    error: null,
    isPastChatsOpen: false,
    request: turn.request,
  };
  if (turn.question === null) {
    return {
      ...started,
      messages: withPromptRun(session.messages, turn.assistantId),
    };
  }
  return {
    ...started,
    input: "",
    isQuestionPending: false,
    messages: withPendingTurn(
      session.messages,
      turn.question,
      turn.assistantId
    ),
  };
};

interface StoppedTurn {
  assistantId: string;
  /// What the turn was to replace, when the last one was asked again.
  replaced?: ChatMessage[] | undefined;
}

/// Stopped before its first word, a new answer gives way to the one it was to replace.
export const stoppedTurn = (
  session: ChatSessionState,
  { assistantId, replaced }: StoppedTurn
): Partial<ChatSessionState> => {
  const messages = dropEmptyAssistantTurn(session.messages, assistantId);
  const wasUnanswered = messages.length < session.messages.length;
  return { messages: wasUnanswered && replaced ? replaced : messages };
};

interface FailedTurn extends StoppedTurn {
  /// The chat to go back to if the question that failed was an edited one.
  edited?: ChatMessage[] | null;
  failure: ChatNotice;
  question: string | null;
}

/// The question goes back to the composer unless something newer was typed there.
export const failedTurn = (
  session: ChatSessionState,
  turn: FailedTurn
): Partial<ChatSessionState> => {
  const messages = withoutUnansweredTurn(session.messages, turn.assistantId);
  const wasUnanswered = messages.length < session.messages.length;
  if (wasUnanswered && turn.replaced) {
    return {
      error: turn.failure,
      input: session.input,
      messages: turn.replaced,
    };
  }
  const restoredDraft =
    wasUnanswered && session.input === "" ? turn.question : null;
  return {
    edited: restoredDraft === null ? null : (turn.edited ?? null),
    error: turn.failure,
    input: restoredDraft ?? session.input,
    messages,
  };
};

interface PendingQuestionGate {
  contextState: ChatContextEvent["state"];
  modelState: PolishStatus["state"];
  session: ChatSessionState;
}

/// A transcript handed over whole goes out once its reference is known and the model can take it.
export const pendingQuestionIsDue = ({
  contextState,
  modelState,
  session,
}: PendingQuestionGate) =>
  session.isQuestionPending &&
  session.request === null &&
  contextState !== "loading" &&
  modelState === "ready";

const IS_MODEL_GETTING_READY: Record<PolishStatus["state"], boolean> = {
  downloading: true,
  loading: true,
  not_downloaded: false,
  preparing: true,
  ready: false,
  repair: false,
  verifying: true,
};

interface ChatEdgeInputs {
  generation: number;
  modelState: PolishStatus["state"];
  store: ChatSessionStore;
}

export const chatEdgeFor = ({
  generation,
  modelState,
  store,
}: ChatEdgeInputs): IslandEdge | null => {
  if (store.dictation === "recording") {
    return "voice";
  }
  const isWorking =
    store.dictation === "transcribing" ||
    chatSessionFor(store, generation).request !== null ||
    IS_MODEL_GETTING_READY[modelState];
  return isWorking ? "pulse" : null;
};
