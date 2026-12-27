import { beforeEach, describe, expect, it } from "bun:test";
import { LOADING } from "@/lib/async/load-state";
import { mockExports } from "@/test/mock-exports";

const typedEntry = (id: number) => ({
  app_bundle_id: null,
  app_name: "Notes",
  content: `typed ${id}`,
  duration_ms: 1000,
  id,
  timestamp: id,
  window_title: null,
});

// Answers per command, in call order; an empty list once used up.
const answers = new Map<string, Promise<unknown>[]>();
const answerNext = (command: string, answer: Promise<unknown>) =>
  answers.set(command, [...(answers.get(command) ?? []), answer]);

await mockExports("@tauri-apps/api/core", {
  invoke: (command: string) =>
    answers.get(command)?.shift() ?? Promise.resolve([]),
});

// a static import would load the store before the Tauri mock exists
const { useHistorySourcesStore } = await import(
  "@/features/history/feed/history-sources-store"
);

beforeEach(() => {
  answers.clear();
  useHistorySourcesStore.setState({
    captures: LOADING,
    dictations: LOADING,
    typed: LOADING,
  });
});

describe("history sources", () => {
  it("reloads one source and leaves the others as they were", async () => {
    answerNext("get_input_entries", Promise.resolve([typedEntry(1)]));
    await useHistorySourcesStore.getState().reload("typed");
    const { captures, typed } = useHistorySourcesStore.getState();
    expect(typed).toEqual({ data: [typedEntry(1)], status: "ready" });
    expect(captures).toBe(LOADING);
  });

  it("keeps a source's failure so its page can say why", async () => {
    answerNext("get_captures", Promise.reject("database is locked"));
    await useHistorySourcesStore.getState().reload("captures");
    expect(useHistorySourcesStore.getState().captures).toEqual({
      detail: "database is locked",
      status: "error",
    });
  });

  it("lands only the newest of two overlapping reloads", async () => {
    const slow = Promise.withResolvers<unknown>();
    answerNext("get_input_entries", slow.promise);
    answerNext("get_input_entries", Promise.resolve([typedEntry(2)]));
    const { reload } = useHistorySourcesStore.getState();
    const first = reload("typed");
    await reload("typed");
    slow.resolve([typedEntry(1)]);
    await first;
    expect(useHistorySourcesStore.getState().typed).toEqual({
      data: [typedEntry(2)],
      status: "ready",
    });
  });

  it("retry shows the failed sources loading, then reads them again", async () => {
    useHistorySourcesStore.setState({
      captures: { detail: "locked", status: "error" },
      typed: { detail: "locked", status: "error" },
    });
    const reading = useHistorySourcesStore
      .getState()
      .retry(["captures", "typed"]);
    expect(useHistorySourcesStore.getState().captures).toEqual(LOADING);
    expect(useHistorySourcesStore.getState().typed).toEqual(LOADING);
    await reading;
    const { captures, dictations, typed } = useHistorySourcesStore.getState();
    expect(captures).toEqual({ data: [], status: "ready" });
    expect(typed).toEqual({ data: [], status: "ready" });
    expect(dictations).toBe(LOADING);
  });

  it("retry with no list reads every source", async () => {
    await useHistorySourcesStore.getState().retry();
    const { captures, dictations, typed } = useHistorySourcesStore.getState();
    for (const source of [captures, dictations, typed]) {
      expect(source).toEqual({ data: [], status: "ready" });
    }
  });
});
