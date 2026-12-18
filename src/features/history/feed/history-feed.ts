import type {
  HistoryEntry,
  InputEntry,
} from "@/features/history/feed/history-schemas";
import type { SubPageId } from "@/features/navigation/navigation";
import { LOADING, type Load } from "@/lib/async/load-state";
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

export interface SourceLoads {
  captures: Load<Capture[]>;
  dictations: Load<HistoryEntry[]>;
  typed: Load<InputEntry[]>;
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

export interface SourceFailure {
  /** The backend's reason, when it gave one. */
  detail?: string;
  source: SourceName;
}

export type SourcesView =
  | { status: "loading" }
  | { failures: SourceFailure[]; status: "error" }
  | { failures: SourceFailure[]; sources: FeedSources; status: "ready" };

/** The sources a page needs, once all are in: what loaded, and which failed. */
export const combineSources = (
  sources: SourceLoads,
  needed: readonly SourceName[]
): SourcesView => {
  if (needed.some((name) => sources[name].status === "loading")) {
    return LOADING;
  }
  const failures = needed.flatMap((source): SourceFailure[] => {
    const load = sources[source];
    return load.status === "error" ? [{ detail: load.detail, source }] : [];
  });
  if (failures.length === needed.length) {
    return { failures, status: "error" };
  }
  const entriesOf = <T>(name: SourceName, load: Load<T[]>): T[] =>
    needed.includes(name) && load.status === "ready" ? load.data : [];
  return {
    failures,
    sources: {
      captures: entriesOf("captures", sources.captures),
      dictations: entriesOf("dictations", sources.dictations),
      typed: entriesOf("typed", sources.typed),
    },
    status: "ready",
  };
};

/** Rail count of a filter: its entries that loaded; null while loading or when none did. */
export const filterCount = (filter: FeedFilter, sources: SourceLoads) => {
  const view = combineSources(sources, sourcesFor(filter));
  if (view.status !== "ready") {
    return null;
  }
  const { captures, dictations, typed } = view.sources;
  return captures.length + dictations.length + typed.length;
};
