import { describe, expect, it } from "bun:test";
import {
  CHAT_ROLES,
  type ChatMessage,
  withPendingTurn,
  withPromptRun,
} from "@/features/overlay-chat/chat";
import {
  canRetry,
  editedSession,
  lastTurn,
  typedSession,
} from "@/features/overlay-chat/session/last-turn";

const answered = (
  messages: ChatMessage[],
  content: string,
  steps?: ChatMessage["steps"]
): ChatMessage[] =>
  messages.map((message, index) =>
    index === messages.length - 1
      ? { ...message, content, ...(steps ? { steps } : {}) }
      : message
  );

const first = answered(withPendingTurn([], "What is this?", "a1"), "A cat");
const second = answered(withPendingTurn(first, "Shorter", "a2"), "Cat");

describe("the last turn", () => {
  it("is asked again without the turn it replaces", () => {
    const turn = lastTurn(second);

    expect(turn?.question).toBe("Shorter");
    expect(turn?.before).toEqual(first);
  });

  it("runs the prompt again when nothing was typed", () => {
    const turn = lastTurn(answered(withPromptRun(first, "a2"), "Un chat"));

    expect(turn?.question).toBeNull();
    expect(turn?.before).toEqual(first);
  });

  it("does not exist before the first question", () => {
    expect(lastTurn([])).toBeNull();
  });
});

describe("asking again", () => {
  const withStep = (succeeded: boolean, findings: string | null) =>
    answered(second, "", [{ findings, message: "A step", succeeded }]);

  it("is offered for words, for what was read, and for what failed", () => {
    expect(canRetry(second)).toBe(true);
    expect(canRetry(withStep(true, "Two photos"))).toBe(true);
    expect(canRetry(withStep(false, null))).toBe(true);
  });

  it("is never offered for something already done, which would happen twice", () => {
    expect(canRetry(withStep(true, null))).toBe(false);
  });
});

describe("editing the last question", () => {
  it("puts it back in the message box and removes its answer", () => {
    expect(editedSession({ input: "", messages: second })).toEqual({
      edited: second,
      error: null,
      input: "Shorter",
      messages: first,
    });
  });

  it("brings the answer back when the box is emptied instead", () => {
    expect(typedSession({ edited: second }, "Short")).toEqual({
      input: "Short",
      isQuestionPending: false,
    });
    expect(typedSession({ edited: second }, "")).toEqual({
      edited: null,
      input: "",
      isQuestionPending: false,
      messages: second,
    });
  });

  it("leaves the chat alone when an ordinary draft is emptied", () => {
    expect(typedSession({ edited: null }, "")).toEqual({
      input: "",
      isQuestionPending: false,
    });
  });

  it("never replaces something already typed", () => {
    expect(editedSession({ input: "Draft", messages: second })).toBeNull();
  });

  it("has nothing to edit after a prompt ran by itself", () => {
    const run = answered(withPromptRun([], "a1"), "Un chat");
    expect(editedSession({ input: "", messages: run })).toBeNull();
  });
});

it("a turn always starts with what the user asked", () => {
  expect(lastTurn(second)?.before.at(-1)?.role).toBe(CHAT_ROLES.assistant);
});
