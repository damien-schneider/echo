import type { EntriesLoad } from "@/features/history/feed/history-actions";
import type {
  HistoryEntry,
  InputEntry,
} from "@/features/history/feed/history-schemas";
import type { SubPageId } from "@/features/navigation/navigation";
import type { Capture } from "@/lib/types";

interface FeedFields {
  /** App the text went to or came from; null when the backend does not know. */
  app: string | null;
  key: string;
  text: string;
  /** Unix seconds. */
  timestamp: number;
}

export type FeedEntry =
  | (FeedFields & { entry: HistoryEntry; kind: "dictation" })
  | (FeedFields & { entry: InputEntry; kind: "typed" })
  | (FeedFields & { entry: Capture; kind: "capture" });

export type FeedKind = FeedEntry["kind"];

export type FeedFilter = Exclude<SubPageId<"history">, "files">;

const KINDS_BY_FILTER: Record<FeedFilter, readonly FeedKind[]> = {
  all: ["dictation", "typed", "capture"],
  captures: ["capture"],
  dictations: ["dictation"],
  typed: ["typed"],
};

const FILE_TITLE_PREFIX = "File: ";

/** File transcriptions are saved as history entries titled "File: <name>". */
export const fileSourceOf = (entry: HistoryEntry): string | null =>
  entry.title.startsWith(FILE_TITLE_PREFIX)
    ? entry.title.slice(FILE_TITLE_PREFIX.length)
    : null;

/** What was pasted: the cleaned-up text when there is one. */
export const dictationText = (entry: HistoryEntry): string =>
  entry.post_processed_text?.trim()
    ? entry.post_processed_text
    : entry.transcription_text;

export const dictationToFeed = (entry: HistoryEntry): FeedEntry => ({
  app: fileSourceOf(entry),
  entry,
  key: `dictation-${entry.id}`,
  kind: "dictation",
  text: dictationText(entry),
  timestamp: entry.timestamp,
});

export const typedToFeed = (entry: InputEntry): FeedEntry => ({
  app: entry.app_name.trim() || null,
  entry,
  key: `typed-${entry.id}`,
  kind: "typed",
  text: entry.content,
  timestamp: entry.timestamp,
});

export const captureToFeed = (entry: Capture): FeedEntry => ({
  app: entry.app_name?.trim() || null,
  entry,
  key: `capture-${entry.id}`,
  kind: "capture",
  text: entry.content,
  timestamp: entry.timestamp,
});

export interface FeedSources {
  captures: readonly Capture[];
  dictations: readonly HistoryEntry[];
  typed: readonly InputEntry[];
}

/** Entries the filter shows, newest first. */
export const feedFor = (
  filter: FeedFilter,
  sources: FeedSources
): FeedEntry[] => {
  const kinds = KINDS_BY_FILTER[filter];
  const entries = [
    ...(kinds.includes("dictation")
      ? sources.dictations.map(dictationToFeed)
      : []),
    ...(kinds.includes("typed") ? sources.typed.map(typedToFeed) : []),
    ...(kinds.includes("capture") ? sources.captures.map(captureToFeed) : []),
  ];
  return entries.sort((a, b) => b.timestamp - a.timestamp);
};

export const filterKinds = (filter: FeedFilter) => KINDS_BY_FILTER[filter];

export const feedCounts = (sources: FeedSources) => ({
  all:
    sources.dictations.length + sources.typed.length + sources.captures.length,
  captures: sources.captures.length,
  dictations: sources.dictations.length,
  typed: sources.typed.length,
});

export interface SourceLoads {
  captures: EntriesLoad<Capture>;
  dictations: EntriesLoad<HistoryEntry>;
  typed: EntriesLoad<InputEntry>;
}

export type SourceName = keyof SourceLoads;

export const SOURCE_NAMES = [
  "dictations",
  "typed",
  "captures",
] as const satisfies readonly SourceName[];

const SOURCES_BY_KIND: Record<FeedKind, SourceName> = {
  capture: "captures",
  dictation: "dictations",
  typed: "typed",
};

export const sourcesFor = (filter: FeedFilter) =>
  KINDS_BY_FILTER[filter].map((kind) => SOURCES_BY_KIND[kind]);

export type SourcesView =
  | { status: "loading" }
  | { message: string; status: "failed" }
  | { sources: FeedSources; status: "loaded" };

/** One state for the sources a page needs: failed if any failed, loading until all are in. */
export const combineSources = (
  sources: SourceLoads,
  needed: readonly SourceName[]
): SourcesView => {
  for (const name of needed) {
    const load = sources[name];
    if (load.status === "failed") {
      return { message: load.message, status: "failed" };
    }
  }
  if (needed.some((name) => sources[name].status === "loading")) {
    return { status: "loading" };
  }
  const entriesOf = <T>(name: SourceName, load: EntriesLoad<T>): T[] =>
    needed.includes(name) && load.status === "loaded" ? load.entries : [];
  return {
    sources: {
      captures: entriesOf("captures", sources.captures),
      dictations: entriesOf("dictations", sources.dictations),
      typed: entriesOf("typed", sources.typed),
    },
    status: "loaded",
  };
};
