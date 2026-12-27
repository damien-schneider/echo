import { describe, expect, it } from "bun:test";
import { toolChoices } from "@/features/overlay-chat/tools/tool-choices";
import type { OwnTool, OwnToolPack } from "@/lib/types";

const MORNING: OwnTool = {
  id: "morning",
  name: "Start my day",
  steps: [
    { kind: "open_app", name: "Slack" },
    { kind: "open_link", link: "https://linear.app" },
  ],
  used_when: "",
};
const TASK: OwnTool = {
  id: "task",
  name: "New task",
  steps: [{ kind: "open_link", link: "things:///add?title={text}" }],
  used_when: "",
};
const pack = (enabled: boolean, tools: OwnTool[]): OwnToolPack => ({
  enabled,
  id: "pack",
  name: "Work",
  tools,
});

describe("the user's tools in the / menu", () => {
  it("say what they open, and run by their name", () => {
    expect(toolChoices([pack(true, [MORNING])], false)).toEqual([
      {
        detail: "Opens Slack, then linear.app",
        label: "Start my day",
        message: "Start my day",
        sendsAtOnce: true,
        value: "tool-morning",
      },
    ]);
  });

  it("wait for their words, unless the selected text gives them", () => {
    const [alone] = toolChoices([pack(true, [TASK])], false);
    expect(alone).toMatchObject({ message: "New task: ", sendsAtOnce: false });
    const [onText] = toolChoices([pack(true, [TASK])], true);
    expect(onText).toMatchObject({ message: "New task", sendsAtOnce: true });
  });

  it("leave with the pack they are in", () => {
    expect(toolChoices([pack(false, [MORNING])], false)).toEqual([]);
  });
});
