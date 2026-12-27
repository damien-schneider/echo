import { describe, expect, it } from "bun:test";
import {
  type ChatMessage,
  withPendingTurn,
  withPromptRun,
} from "@/features/overlay-chat/chat";
import {
  chatContent,
  chatTitle,
  reopenedChat,
} from "@/features/overlay-chat/past/past-chats";

const selection = {
  source: "selection" as const,
  text: "Bonjour à tous,\nla réunion est déplacée",
  rest: null,
};

const translate = {
  id: "translate",
  instruction: "Translate.",
  name: "Translate",
};

const answered = (messages: ChatMessage[], content: string): ChatMessage[] =>
  messages.map((message, index) =>
    index === messages.length - 1 ? { ...message, content } : message
  );

const asked = answered(withPendingTurn([], "What  is\nthis?", "a1"), "A mail");

describe("the title of a past chat", () => {
  it("is its first question, on one line", () => {
    expect(
      chatTitle({ context: selection, messages: asked, prompt: null })
    ).toBe("What is this?");
  });

  it("is the prompt and the text it ran on when nothing was asked", () => {
    const run = answered(withPromptRun([], "a1"), "Hello everyone");
    expect(
      chatTitle({
        context: selection,
        messages: run,
        prompt: translate,
      })
    ).toBe("Translate: Bonjour à tous, la réunion est déplacée");
  });

  it("never fills the list with one long question", () => {
    const long = withPendingTurn([], "word ".repeat(100), "a1");
    expect(
      chatTitle({ context: null, messages: long, prompt: null }).length
    ).toBeLessThanOrEqual(80);
  });
});

describe("a reopened chat", () => {
  it("goes on with its own text and prompt, and reruns nothing", () => {
    const content = chatContent({
      context: selection,
      messages: asked,
      prompt: translate,
    });

    expect(reopenedChat({ content, id: 7, title: "What is this?" })).toEqual({
      error: null,
      firstReadId: null,
      isPromptRunArmed: false,
      isQuestionPending: false,
      messages: asked,
      reopened: { context: selection, prompt: translate },
      saved: { id: 7, title: "What is this?" },
    });
  });

  it("fails loudly when what was saved can’t be read", () => {
    expect(() =>
      reopenedChat({ content: '{"messages":3}', id: 7, title: "Broken" })
    ).toThrow();
  });
});
