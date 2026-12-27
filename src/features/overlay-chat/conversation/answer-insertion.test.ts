import { describe, expect, it } from "bun:test";
import {
  answerForKeys,
  answerInsertion,
} from "@/features/overlay-chat/conversation/answer-insertion";

const insert = () => undefined;

describe("answerInsertion", () => {
  it("warns that the answer takes the place of the selected text", () => {
    const selected = {
      source: "selection",
      text: "Hi",
      rest: null,
    } as const;

    expect(answerInsertion({ insert, platform: "mac", selected })).toEqual({
      insert,
      keys: "⌘ ↩",
      label: "Replace selection",
    });
  });

  it("never replaces a selection the model read only the beginning of", () => {
    const selected = {
      rest: " and the end",
      source: "selection",
      text: "The beginning",
    } as const;

    expect(answerInsertion({ insert, platform: "mac", selected })).toBeNull();
  });

  it("adds to the text when only the clipboard was read", () => {
    const selected = {
      source: "clipboard",
      text: "Hi",
      rest: null,
    } as const;

    expect(answerInsertion({ insert, platform: "windows", selected })).toEqual({
      insert,
      keys: "Ctrl ↩",
      label: "Insert",
    });
  });
});

describe("answerForKeys", () => {
  const question = { content: "Hi", id: "1", role: "user" } as const;
  const answered = {
    input: "",
    isResponding: false,
    messages: [
      question,
      { content: "Hello", id: "2", role: "assistant" as const },
    ],
  };

  it("is what the chat said last", () => {
    expect(answerForKeys(answered)).toBe("Hello");
  });

  it("is nothing while a message is being written or answered", () => {
    expect(answerForKeys({ ...answered, input: "And" })).toBeNull();
    expect(answerForKeys({ ...answered, isResponding: true })).toBeNull();
  });

  it("is nothing after an order that needed no words", () => {
    const order = { content: "", id: "2", role: "assistant" as const };
    expect(
      answerForKeys({ ...answered, messages: [question, order] })
    ).toBeNull();
  });
});
