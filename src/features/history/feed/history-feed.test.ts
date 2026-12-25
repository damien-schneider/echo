import { describe, expect, it } from "bun:test";
import {
  combineSources,
  dictationText,
  feedFor,
  fileSourceOf,
  filterCount,
  type SourceLoads,
  sourcesFor,
} from "@/features/history/feed/history-feed";
import type {
  HistoryEntry,
  InputEntry,
} from "@/features/history/feed/history-schemas";
import type { Capture } from "@/lib/types";

const dictation = (
  id: number,
  timestamp: number,
  extra: Partial<HistoryEntry> = {}
): HistoryEntry => ({
  file_name: `echo-${id}.wav`,
  id,
  post_process_prompt: null,
  post_processed_text: null,
  saved: false,
  timestamp,
  title: "December 17, 2026 - 9:12AM",
  transcription_text: `dictation ${id}`,
  ...extra,
});

const typed = (id: number, timestamp: number): InputEntry => ({
  app_bundle_id: null,
  app_name: "Notes",
  content: `typed ${id}`,
  duration_ms: 1200,
  id,
  timestamp,
  window_title: null,
});

const capture = (id: number, timestamp: number): Capture => ({
  app_name: null,
  content: `capture ${id}`,
  id,
  timestamp,
});

const sources = {
  captures: [capture(1, 250)],
  dictations: [dictation(1, 300), dictation(2, 100)],
  typed: [typed(1, 200)],
};

describe("the history feed", () => {
  it("merges every kind newest first on All", () => {
    expect(feedFor("all", sources).map((entry) => entry.key)).toEqual([
      "dictation-1",
      "capture-1",
      "typed-1",
      "dictation-2",
    ]);
  });

  it("shows one kind on each filter", () => {
    expect(feedFor("dictations", sources).map((e) => e.kind)).toEqual([
      "dictation",
      "dictation",
    ]);
    expect(feedFor("typed", sources).map((e) => e.kind)).toEqual(["typed"]);
    expect(feedFor("captures", sources).map((e) => e.kind)).toEqual([
      "capture",
    ]);
  });

  it("names the app only when the entry knows it", () => {
    const [first, second, third] = feedFor("all", {
      ...sources,
      dictations: [dictation(1, 300)],
    });

    expect(first?.app).toBeNull();
    expect(second?.app).toBeNull();
    expect(third?.app).toBe("Notes");
  });
});

describe("a dictation", () => {
  it("shows the cleaned-up text when there is one", () => {
    expect(
      dictationText(dictation(1, 0, { post_processed_text: "Cleaned." }))
    ).toBe("Cleaned.");
    expect(dictationText(dictation(1, 0, { post_processed_text: "  " }))).toBe(
      "dictation 1"
    );
  });

  it("names the file it was transcribed from", () => {
    expect(fileSourceOf(dictation(1, 0, { title: "File: standup-1214" }))).toBe(
      "standup-1214"
    );
    expect(fileSourceOf(dictation(1, 0))).toBeNull();
  });
});

describe("combining the sources a page needs", () => {
  const loaded = {
    captures: { data: [capture(1, 1)], status: "ready" },
    dictations: { data: [dictation(1, 1)], status: "ready" },
    typed: { detail: "database is locked", status: "error" },
  } as const satisfies SourceLoads;

  it("shows what loaded and names the source that failed", () => {
    const view = combineSources(loaded, sourcesFor("all"));

    expect(view.status).toBe("ready");
    expect(view.status === "ready" && view.failures).toEqual([
      { detail: "database is locked", source: "typed" },
    ]);
    expect(view.status === "ready" && view.sources.dictations).toHaveLength(1);
  });

  it("fails when every needed source failed", () => {
    expect(combineSources(loaded, sourcesFor("typed"))).toEqual({
      failures: [{ detail: "database is locked", source: "typed" }],
      status: "error",
    });
  });

  it("ignores a source the page does not show", () => {
    const view = combineSources(loaded, sourcesFor("dictations"));

    expect(view.status).toBe("ready");
    expect(view.status === "ready" && view.sources.captures).toEqual([]);
    expect(view.status === "ready" && view.failures).toEqual([]);
  });

  it("waits until every needed source is in", () => {
    expect(
      combineSources(
        { ...loaded, captures: { status: "loading" } },
        sourcesFor("all")
      )
    ).toEqual({ status: "loading" });
  });
});

describe("rail counts", () => {
  const loads = {
    captures: { data: [capture(1, 1)], status: "ready" },
    dictations: {
      data: [dictation(1, 1), dictation(2, 2)],
      status: "ready",
    },
    typed: { detail: "database is locked", status: "error" },
  } as const satisfies SourceLoads;

  it("counts the entries of each filter that loaded", () => {
    expect(filterCount("all", loads)).toBe(3);
    expect(filterCount("dictations", loads)).toBe(2);
    expect(filterCount("captures", loads)).toBe(1);
  });

  it("shows no count for a filter that failed or is still loading", () => {
    expect(filterCount("typed", loads)).toBeNull();
    expect(
      filterCount("all", { ...loads, captures: { status: "loading" } })
    ).toBeNull();
  });
});
