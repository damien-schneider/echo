import { describe, expect, it } from "bun:test";
import type { SourceLoads } from "@/features/history/feed/history-feed";
import { historyRailBadges } from "@/features/history/use-history-rail-badges";
import { LOADING, loaded } from "@/lib/async/load-state";
import type { FileTranscriptionItem } from "@/stores/file-transcription-store";

const job = (
  id: string,
  status: FileTranscriptionItem["status"]
): FileTranscriptionItem => ({
  fileName: `${id}.m4a`,
  id,
  message: "",
  progress: 0,
  status,
  timestamp: 0,
});

const typedEntry = (id: number) => ({
  app_bundle_id: null,
  app_name: "Notes",
  content: `typed ${id}`,
  duration_ms: 1000,
  id,
  timestamp: id,
  window_title: null,
});

const badgeOf = (badges: ReturnType<typeof historyRailBadges>, page: string) =>
  badges.find((badge) => badge.page === page)?.badge;

describe("history rail badges", () => {
  it("counts each page's entries and leaves empty pages bare", () => {
    const sources: SourceLoads = {
      captures: loaded([]),
      dictations: loaded([]),
      typed: loaded([typedEntry(1), typedEntry(2)]),
    };
    const badges = historyRailBadges(sources, []);
    expect(badgeOf(badges, "all")).toEqual({ count: 2 });
    expect(badgeOf(badges, "typed")).toEqual({ count: 2 });
    expect(badgeOf(badges, "dictations")).toBeNull();
    expect(badgeOf(badges, "captures")).toBeNull();
  });

  it("shows no count while a page's sources are still loading", () => {
    const sources: SourceLoads = {
      captures: loaded([]),
      dictations: LOADING,
      typed: loaded([typedEntry(1)]),
    };
    const badges = historyRailBadges(sources, []);
    expect(badgeOf(badges, "all")).toBeNull();
    expect(badgeOf(badges, "typed")).toEqual({ count: 1 });
  });

  it("counts only the file jobs still running", () => {
    const sources: SourceLoads = {
      captures: loaded([]),
      dictations: loaded([]),
      typed: loaded([]),
    };
    const jobs = [
      job("a", "transcribing"),
      job("b", "complete"),
      job("c", "error"),
      job("d", "extracting"),
    ];
    expect(badgeOf(historyRailBadges(sources, jobs), "files")).toEqual({
      count: 2,
    });
    expect(badgeOf(historyRailBadges(sources, []), "files")).toBeNull();
  });
});
