import { describe, expect, it } from "bun:test";
import {
  isToolChanged,
  packSwitched,
  readyTool,
  shownTools,
  stepsSummary,
  stepWritten,
  takesText,
  withoutPack,
  withoutTool,
  withPack,
  withTool,
} from "@/features/tools/packs/tool-packs";
import type { OwnTool, OwnToolPack, OwnToolStep } from "@/lib/types";

const tool = (id: string, steps: OwnTool["steps"] = []): OwnTool => ({
  id,
  name: `Tool ${id}`,
  steps,
  used_when: "",
});

const pack = (id: string, tools: OwnTool[] = []): OwnToolPack => ({
  enabled: true,
  id,
  name: id,
  tools,
});

describe("the user's packs", () => {
  it("keep a changed tool in its place", () => {
    const packs = [pack("work", [tool("a"), tool("b")]), pack("home")];
    const renamed = { ...tool("a"), name: "Morning" };

    expect(withTool(packs, "work", renamed)).toEqual([
      pack("work", [renamed, tool("b")]),
      pack("home"),
    ]);
  });

  it("add a new tool at the end of the pack it was started in", () => {
    const packs = [pack("work", [tool("a")]), pack("home")];
    expect(withTool(packs, "work", tool("b"))[0]?.tools).toEqual([
      tool("a"),
      tool("b"),
    ]);
  });

  it("lose only the tool or the pack that is deleted", () => {
    const packs = [pack("work", [tool("a"), tool("b")]), pack("home")];
    expect(withoutTool(packs, "a")[0]?.tools).toEqual([tool("b")]);
    expect(withoutPack(packs, "work")).toEqual([pack("home")]);
  });

  it("change by themselves", () => {
    const packs = [pack("work"), pack("home")];
    expect(withPack(packs, "home", { enabled: false })).toEqual([
      pack("work"),
      { ...pack("home"), enabled: false },
    ]);
  });
});

describe("tools being written", () => {
  it("show in their pack before they are saved", () => {
    const drafts = { new: { packId: "work", tool: tool("new") } };
    expect(shownTools(pack("work", [tool("a")]), drafts)).toEqual([
      { isNew: false, tool: tool("a") },
      { isNew: true, tool: tool("new") },
    ]);
    expect(shownTools(pack("home"), drafts)).toEqual([]);
  });

  it("show once after they are saved", () => {
    const drafts = { a: { packId: "work", tool: tool("a") } };
    expect(shownTools(pack("work", [tool("a")]), drafts)).toHaveLength(1);
  });
});

describe("a built-in pack", () => {
  it("turned off is remembered once, and forgotten when it is back on", () => {
    expect(packSwitched(["web"], "notes", false)).toEqual(["web", "notes"]);
    expect(packSwitched(["web"], "web", false)).toEqual(["web"]);
    expect(packSwitched(["web", "notes"], "web", true)).toEqual(["notes"]);
  });
});

describe("what a tool does", () => {
  it("is told in the order it happens", () => {
    expect(
      stepsSummary([
        { kind: "open_app", name: "Slack" },
        { kind: "open_link", link: "https://linear.app/new?title={text}" },
      ])
    ).toBe("Opens Slack, then linear.app");
  });

  it("names a link to another app by the link itself", () => {
    expect(
      stepsSummary([{ kind: "open_link", link: "things:///add?title={text}" }])
    ).toBe("Opens things:///add?title={text}");
  });

  it("asks for words only when a link has a place for them", () => {
    expect(
      takesText(tool("a", [{ kind: "open_link", link: "https://a.b/{text}" }]))
    ).toBe(true);
    expect(takesText(tool("a", [{ kind: "open_app", name: "{text}" }]))).toBe(
      false
    );
  });
});

describe("a step being written", () => {
  const link = (written: string): OwnToolStep => ({
    kind: "open_link",
    link: written,
  });
  const app = (written: string): OwnToolStep => ({
    kind: "open_app",
    name: written,
  });

  it("opens the app it names", () => {
    expect(stepWritten("Slack", [])).toEqual(app("Slack"));
    expect(stepWritten("Visual Studio Code", [])).toEqual(
      app("Visual Studio Code")
    );
  });

  it("opens a link in whichever form it is written", () => {
    for (const written of [
      "https://linear.app",
      "things:///add?title={text}",
      "mailto:paul@example.com",
      "linear.app",
      "example.com/search?q={text}",
    ]) {
      expect(stepWritten(written, [])).toEqual(link(written));
    }
  });

  it("opens an installed app even when its name reads like a site", () => {
    expect(stepWritten("draw.io", ["draw.io"])).toEqual(app("draw.io"));
    expect(stepWritten("Draw.io", ["draw.io"])).toEqual(app("Draw.io"));
  });

  it("gets its whole link once the tool is saved or tried", () => {
    const written = tool("a", [
      { kind: "open_app", name: "Slack" },
      { kind: "open_link", link: " linear.app " },
      { kind: "open_link", link: "things:///add?title={text}" },
    ]);
    expect(readyTool(written).steps).toEqual([
      { kind: "open_app", name: "Slack" },
      { kind: "open_link", link: "https://linear.app" },
      { kind: "open_link", link: "things:///add?title={text}" },
    ]);
  });
});

describe("a draft of a saved tool", () => {
  const saved = tool("a", [{ kind: "open_app", name: "Slack" }]);

  it("has something to save only while it says something else", () => {
    const renamed = { ...saved, name: "Morning" };

    expect(isToolChanged(saved, { packId: "work", tool: renamed })).toBe(true);
    expect(isToolChanged(saved, { packId: "work", tool: { ...saved } })).toBe(
      false
    );
    expect(isToolChanged(saved, undefined)).toBe(false);
  });
});
