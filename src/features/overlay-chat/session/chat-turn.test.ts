import { beforeEach, describe, expect, test } from "bun:test";
import type { ChatMessage } from "@/features/overlay-chat/chat";
import type { PolishStatus } from "@/lib/types";
import { mockExports } from "@/test/mock-exports";

type Command = (args: Record<string, unknown>) => unknown;

let commands: Record<string, Command> = {};
let publishAnswer: (answer: string) => void = () => undefined;

await mockExports("@tauri-apps/api/core", {
  invoke: async (command: string, args: Record<string, unknown> = {}) =>
    commands[command]?.(args) ?? null,
});

await mockExports("@tauri-apps/api/event", {
  listen: (_: string, handler: (event: { payload: unknown }) => void) => {
    publishAnswer = (answer) =>
      handler({ payload: { answer, stream_id: streamId } });
    return Promise.resolve(() => undefined);
  },
});

// a static import would load the chat before the Tauri mocks exist
const { sendChatTurn } = await import(
  "@/features/overlay-chat/session/chat-turn"
);
const { chatSessionFor, restartChatSession, useChatSessionStore } =
  await import("@/features/overlay-chat/session/chat-session-store");

const GENERATION = 1;
const READY: PolishStatus = { message: "Ready", state: "ready" };

let streamId = "";
let savedChats: ChatMessage[][] = [];

const session = () =>
  chatSessionFor(useChatSessionStore.getState(), GENERATION);

const ask = (question: string, before?: ChatMessage[]) =>
  sendChatTurn({
    ...(before ? { before } : {}),
    context: null,
    generation: GENERATION,
    modelStatus: READY,
    prompt: null,
    question,
  });

/// Asks, and comes back once the model is writing its answer.
const askSlowly = async (question: string, before?: ChatMessage[]) => {
  const writing = Promise.withResolvers<void>();
  commands.chat_with_polish_model = (args) => {
    streamId = String(args.streamId);
    writing.resolve();
    return new Promise(() => undefined);
  };
  const turn = ask(question, before);
  await writing.promise;
  // in an object, or awaiting this helper would wait for the whole answer
  return { ended: turn };
};

beforeEach(() => {
  savedChats = [];
  commands = {
    chat_with_polish_model: () => ({ answer: "A cat", left_out: 0 }),
    run_chat_tools: () => [],
    save_chat: ({ content }) => {
      savedChats.push(JSON.parse(String(content)).messages);
      return savedChats.length;
    },
  };
  useChatSessionStore.setState({ open: null });
});

const words = (messages: ChatMessage[] | undefined) =>
  messages?.map((message) => message.content);

describe("leaving a chat while it answers", () => {
  test("keeps what was already written in the past chats", async () => {
    const turn = await askSlowly("What is this?");
    publishAnswer("A small");

    restartChatSession(GENERATION);
    await turn.ended;

    expect(words(savedChats.at(-1))).toEqual(["What is this?", "A small"]);
    expect(session().messages).toEqual([]);
    expect(session().saved).toBeNull();
  });

  test("keeps nothing when no word was written yet", async () => {
    const turn = await askSlowly("What is this?");

    restartChatSession(GENERATION);
    await turn.ended;

    expect(savedChats).toEqual([]);
  });
});

describe("asking again", () => {
  test("gives the previous answer back when stopped before the first word", async () => {
    await ask("What is this?");

    const turn = await askSlowly("What is this?", []);
    session().request?.controller.abort();
    await turn.ended;

    expect(words(session().messages)).toEqual(["What is this?", "A cat"]);
    expect(session().request).toBeNull();
  });
});
