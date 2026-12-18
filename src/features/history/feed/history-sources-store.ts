import { listen } from "@tauri-apps/api/event";
import { useEffect } from "react";
import { create } from "zustand";
import {
  loadCaptures,
  loadHistory,
  loadInputEntries,
} from "@/features/history/feed/history-actions";
import {
  SOURCE_NAMES,
  type SourceLoads,
  type SourceName,
} from "@/features/history/feed/history-feed";
import { latestOnly } from "@/lib/async/latest-only";
import { LOADING } from "@/lib/async/load-state";
import { listenCancellable } from "@/lib/tauri-listener";

// A reload started by an event can finish before the one started on mount: only the newest lands.
const READS = {
  captures: latestOnly(loadCaptures),
  dictations: latestOnly(loadHistory),
  typed: latestOnly(loadInputEntries),
};

const UPDATE_EVENTS: Record<SourceName, string> = {
  captures: "captures-updated",
  dictations: "history-updated",
  typed: "input-entries-updated",
};

interface HistorySourcesStore extends SourceLoads {
  reload: (source: SourceName) => Promise<void>;
  /** Shows the loading state again, then loads the sources. */
  retry: (sources?: readonly SourceName[]) => Promise<void>;
}

const initialSources = (): SourceLoads => ({
  captures: LOADING,
  dictations: LOADING,
  typed: LOADING,
});

export const useHistorySourcesStore = create<HistorySourcesStore>()(
  (set, get) => ({
    ...initialSources(),
    reload: async (source) => {
      const read = await READS[source]();
      if (read.current) {
        set({ [source]: read.value });
      }
    },
    retry: async (sources = SOURCE_NAMES) => {
      const loading: Partial<SourceLoads> = {};
      for (const source of sources) {
        loading[source] = LOADING;
      }
      set(loading);
      await Promise.all(sources.map((source) => get().reload(source)));
    },
  })
);

/** Loads the sources and keeps them fresh while the caller is on screen; pass a constant list. */
export const useHistorySources = (
  sources: readonly SourceName[] = SOURCE_NAMES
) => {
  useEffect(() => {
    const { reload } = useHistorySourcesStore.getState();
    for (const source of sources) {
      reload(source);
    }
    const unlistenFns = sources.map((source) =>
      listenCancellable(() =>
        listen(UPDATE_EVENTS[source], () => {
          useHistorySourcesStore.getState().reload(source);
        })
      )
    );
    return () => {
      for (const unlisten of unlistenFns) {
        unlisten();
      }
    };
  }, [sources]);
};
