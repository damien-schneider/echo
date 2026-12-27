import { beforeEach, describe, expect, it } from "bun:test";
import { mockExports } from "@/test/mock-exports";

type Answer = (value: unknown) => void;

const calls: { answer: Answer; draft: unknown; fail: Answer }[] = [];

await mockExports("@tauri-apps/api/core", {
  invoke: (_command: string, { draft }: { draft: unknown }) =>
    new Promise((answer, fail) => {
      calls.push({ answer, draft, fail });
    }),
});

const { tryStateOf, usePromptTryStore } = await import(
  "@/features/prompt-editor/try-it/prompt-try-store"
);

const request = {
  framing: "selection" as const,
  instruction: "Fix it.",
  level: null,
  text: "helo",
};
const store = () => usePromptTryStore.getState();
const stateOf = (id: string) => tryStateOf(store(), id);
const HELLO = { elapsed_ms: 1200, text: "hello" };

describe("trying a prompt", () => {
  beforeEach(() => {
    calls.length = 0;
    store().leave("translate");
  });

  it("shows what the draft gives, on what text, and how long it took", async () => {
    const run = store().run("translate", request);
    expect(stateOf("translate").status).toBe("running");
    expect(calls[0]?.draft).toEqual(request);
    calls[0]?.answer(HELLO);
    await run;

    expect(stateOf("translate")).toEqual({
      result: { elapsedMs: 1200, request, text: "hello" },
      status: "done",
    });
    expect(stateOf("natural").status).toBe("idle");
  });

  it("gives the backend's own reason when it fails", async () => {
    const run = store().run("translate", request);
    calls[0]?.fail("The local model is busy");
    await run;

    expect(stateOf("translate")).toEqual({
      detail: "The local model is busy",
      status: "failed",
    });
  });

  it("goes back to the last result when stopped, and ignores a late answer", async () => {
    const first = store().run("translate", request);
    calls[0]?.answer(HELLO);
    await first;
    const second = store().run("translate", { ...request, text: "wrld" });
    const stopping = store().stop("translate");
    expect(calls[2]?.draft).toBeNull();
    calls[1]?.answer({ elapsed_ms: 1, text: "late" });
    calls[2]?.answer(null);
    await Promise.all([second, stopping]);

    expect(stateOf("translate")).toMatchObject({
      result: { text: "hello" },
      status: "done",
    });
  });

  it("lets go of the model when the editor closes mid-run, and only then", () => {
    store().run("translate", request);
    store().leave("natural");
    expect(calls).toHaveLength(1);
    store().leave("translate");

    expect(calls[1]?.draft).toBeNull();
    expect(stateOf("translate").status).toBe("idle");
    store().leave("translate");
    expect(calls).toHaveLength(2);
  });
});
