import { describe, expect, it } from "bun:test";
import {
  CHAT_ROLES,
  type ChatMessage,
  promptMessages,
  withoutUnansweredTurn,
} from "@/features/overlay-chat/chat";
import {
  isWholeAnswer,
  toolFindings,
  toolRequest,
} from "@/features/overlay-chat/tools/chat-tools";
import type { ToolRun } from "@/features/overlay-chat/tools/tool-run";

const OPENED: ToolRun = {
  findings: null,
  message: "Opened Slack",
  succeeded: true,
};
const READ: ToolRun = {
  findings: "[Visa]\nTwo photos",
  message: "Read in your notes: Visa",
  succeeded: true,
};
const FAILED: ToolRun = {
  findings: null,
  message: "Couldn’t open Slak: no installed app has that name",
  succeeded: false,
};

const user = (content: string): ChatMessage => ({
  content,
  id: `user-${content}`,
  role: CHAT_ROLES.user,
});
const assistant = (content: string, steps?: ToolRun[]): ChatMessage => ({
  content,
  id: `assistant-${content}`,
  role: CHAT_ROLES.assistant,
  ...(steps ? { steps } : {}),
});

describe("what the tools hear", () => {
  it("sends the request with what it may point at", () => {
    const messages = [
      user("Add milk to my Groceries note"),
      assistant("Done."),
      user("and bread too"),
      assistant(""),
    ];

    expect(
      toolRequest(messages, {
        source: "selection",
        text: "two eggs",
        rest: null,
      })
    ).toEqual({
      earlier: "Add milk to my Groceries note",
      last_answer: "Done.",
      question: "and bread too",
      selection: "two eggs",
    });
  });

  it("hands over the whole selection, also what the model has no room to read", () => {
    const context = {
      rest: " and the end",
      source: "selection",
      text: "The beginning",
    } as const;

    expect(toolRequest([user("Save this")], context).selection).toBe(
      "The beginning and the end"
    );
  });

  it("points at nothing in a first message without a selection", () => {
    expect(toolRequest([user("Open Slack"), assistant("")], null)).toEqual({
      earlier: null,
      last_answer: null,
      question: "Open Slack",
      selection: null,
    });
  });
});

describe("what the tools bring back", () => {
  it("is the whole answer when something was only done, or failed", () => {
    expect(isWholeAnswer([OPENED])).toBe(true);
    expect(isWholeAnswer([OPENED, FAILED])).toBe(true);
  });

  it("still needs words when something was read, or when no tool ran", () => {
    expect(isWholeAnswer([OPENED, READ])).toBe(false);
    expect(isWholeAnswer([])).toBe(false);
  });

  it("gives the model only what was read", () => {
    expect(toolFindings([OPENED, READ])).toBe("[Visa]\nTwo photos");
    expect(toolFindings([OPENED])).toBeNull();
  });
});

describe("a conversation with tools", () => {
  it("puts what was found in front of the question it answers", () => {
    const sent = promptMessages(
      [user("What do I need for the visa?"), assistant("")],
      null,
      "[Visa]\nTwo photos"
    );

    expect(sent).toHaveLength(1);
    expect(sent[0]?.content).toContain("[Visa]\nTwo photos");
    expect(sent[0]?.content.endsWith("What do I need for the visa?")).toBe(
      true
    );
  });

  it("remembers a turn that only ran a tool", () => {
    const sent = promptMessages(
      [user("Open Slack"), assistant("", [OPENED]), user("Thanks")],
      null,
      null
    );

    expect(sent.map((message) => message.content)).toEqual([
      "Open Slack",
      "Opened Slack",
      "Thanks",
    ]);
  });

  it("keeps a turn whose tool ran when the words after it failed", () => {
    const messages = [user("Open Slack"), assistant("", [OPENED])];

    expect(withoutUnansweredTurn(messages, "assistant-")).toEqual(messages);
  });
});
