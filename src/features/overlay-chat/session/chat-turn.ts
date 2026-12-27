import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { z } from "zod";
import {
  buildChatSystemPrompt,
  CHAT_ANSWER_EVENT,
  CHAT_ROLES,
  ChatAnswerEventSchema,
  type ChatMessage,
  type ChatPrompt,
  chatFailure,
  chatModelBlock,
  firstReadMessage,
  makeMessageId,
  promptMessages,
  updateAssistantMessage,
  withToolSteps,
} from "@/features/overlay-chat/chat";
import { keepChat } from "@/features/overlay-chat/past/past-chats";
import {
  type ChatRequestHandle,
  changeChatSession,
  changeChatSessionFromRequest,
  chatSessionFor,
  failedTurn,
  sessionOfRequest,
  startedTurn,
  stoppedTurn,
  useChatSessionStore,
} from "@/features/overlay-chat/session/chat-session-store";
import {
  isWholeAnswer,
  toolFindings,
  toolRequest,
} from "@/features/overlay-chat/tools/chat-tools";
import { ToolRunSchema } from "@/features/overlay-chat/tools/tool-run";
import type { ChatTextContext } from "@/features/overlay-controls/runtime/overlay-windows";
import { readCommand } from "@/lib/async/load-state";
import type { PolishStatus } from "@/lib/types";

const abortable = <T>(operation: Promise<T>, signal: AbortSignal): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    const handleAbort = () =>
      reject(signal.reason ?? new Error("Chat request cancelled"));
    if (signal.aborted) {
      handleAbort();
      return;
    }
    signal.addEventListener("abort", handleAbort, { once: true });
    operation.then(resolve, reject).finally(() => {
      signal.removeEventListener("abort", handleAbort);
    });
  });

const ChatReplySchema = z.object({ answer: z.string(), left_out: z.number() });

interface AssistantStreamOptions {
  assistantId: string;
  context: ChatTextContext | null;
  findings: string | null;
  handle: ChatRequestHandle;
  messages: ChatMessage[];
  modelId?: string;
  prompt: ChatPrompt | null;
}

const requestBundledResponse = async (options: AssistantStreamOptions) => {
  const showAnswer = (answer: string) =>
    changeChatSessionFromRequest(options.handle, (session) => ({
      messages: updateAssistantMessage(
        session.messages,
        options.assistantId,
        answer
      ),
    }));
  const stopListening = await listen<unknown>(CHAT_ANSWER_EVENT, (event) => {
    const published = ChatAnswerEventSchema.safeParse(event.payload);
    if (published.success && published.data.stream_id === options.assistantId) {
      showAnswer(published.data.answer);
    }
  });
  try {
    const reply = await abortable(
      readCommand("chat_with_polish_model", ChatReplySchema, {
        messages: promptMessages(
          options.messages,
          options.context,
          options.findings
        ),
        modelId: options.modelId,
        streamId: options.assistantId,
        system: buildChatSystemPrompt(
          options.context,
          options.prompt,
          options.findings
        ),
        thinking: options.handle.thinking,
      }),
      options.handle.controller.signal
    );
    showAnswer(reply.answer);
    changeChatSessionFromRequest(options.handle, () => ({
      firstReadId: firstReadMessage(options.messages, reply.left_out),
    }));
  } finally {
    stopListening();
  }
};

type AssistantTurnOptions = Omit<AssistantStreamOptions, "findings">;

const runTools = async (options: AssistantTurnOptions) => {
  const runs = await abortable(
    readCommand("run_chat_tools", z.array(ToolRunSchema), {
      request: toolRequest(options.messages, options.context),
      streamId: options.assistantId,
    }),
    options.handle.controller.signal
  );
  if (runs.length > 0) {
    changeChatSessionFromRequest(options.handle, (session) => ({
      messages: withToolSteps(session.messages, options.assistantId, runs),
    }));
  }
  return runs;
};

/// A question may need the computer first; running a prompt on a text never does.
const answerTurn = async (options: AssistantTurnOptions, asks: boolean) => {
  try {
    const runs = asks ? await runTools(options) : [];
    if (isWholeAnswer(runs)) {
      return;
    }
    await requestBundledResponse({ ...options, findings: toolFindings(runs) });
  } finally {
    if (options.handle.controller.signal.aborted) {
      await invoke("stop_polish_chat", { streamId: options.assistantId });
    }
  }
};

/// Before the turn ends, so the next one finds the chat it goes on from.
const keepTurn = async (
  handle: ChatRequestHandle,
  about: Pick<AssistantStreamOptions, "context" | "prompt">
) => {
  const session = sessionOfRequest(handle);
  // a question that got no answer is not a chat to come back to
  if (session?.messages.at(-1)?.role !== CHAT_ROLES.assistant) {
    return;
  }
  const { messages, saved } = session;
  try {
    const kept = await keepChat({ ...about, messages, saved });
    changeChatSessionFromRequest(handle, () => ({ saved: kept }));
  } catch (caught) {
    changeChatSessionFromRequest(handle, (session) => ({
      error: session.error ?? chatFailure(caught, "keep this chat for later"),
    }));
  }
};

interface ChatTurnOptions {
  /// The conversation the turn continues; the open one unless the last turn is asked again.
  before?: ChatMessage[];
  context: ChatTextContext | null;
  generation: number;
  modelStatus: PolishStatus;
  prompt: ChatPrompt | null;
  /// `null` runs the active prompt on the reference instead of asking.
  question: string | null;
}

/// Question and pending answer land before any await, so the panel never waits on IPC.
export const sendChatTurn = async (options: ChatTurnOptions) => {
  const question = options.question?.trim() ?? null;
  const store = useChatSessionStore.getState();
  const session = chatSessionFor(store, options.generation);
  if (question === "" || session.request !== null) {
    return;
  }
  const { model, state } = options.modelStatus;
  const block = chatModelBlock(state, model?.name);
  if (block !== null) {
    changeChatSession(options.generation, () => ({ error: { title: block } }));
    return;
  }
  const assistantId = makeMessageId();
  const controller = new AbortController();
  const handle = {
    controller,
    generation: options.generation,
    left: null,
    thinking:
      question !== null && model?.supports_thinking === true && store.thinking,
  };
  const { before } = options;
  const turn = startedTurn(
    { ...session, messages: before ?? session.messages },
    { assistantId, question, request: handle }
  );
  // asking the last turn again leaves the draft in the message box alone
  const started = before ? { ...turn, input: session.input } : turn;
  changeChatSession(options.generation, () => started);
  try {
    await answerTurn(
      {
        assistantId,
        context: options.context,
        handle,
        messages: started.messages,
        modelId: model?.id,
        prompt: options.prompt,
      },
      question !== null
    );
  } catch (caught) {
    const replaced = before && session.messages;
    changeChatSessionFromRequest(handle, (current) =>
      controller.signal.aborted
        ? stoppedTurn(current, { assistantId, replaced })
        : failedTurn(current, {
            assistantId,
            edited: session.edited,
            failure: chatFailure(caught, "get a reply"),
            question,
            replaced,
          })
    );
  } finally {
    await keepTurn(handle, options);
    changeChatSessionFromRequest(handle, () => ({ request: null }));
  }
};
