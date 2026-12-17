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
import { listenCancellable } from "@/lib/tauri-listener";

const LOADERS = {
  captures: loadCaptures,
  dictations: loadHistory,
  typed: loadInputEntries,
} satisfies { [K in SourceName]: () => Promise<SourceLoads[K]> };

const UPDATE_EVENTS: Record<SourceName, string> = {
  captures: "captures-updated",
  dictations: "history-updated",
  typed: "input-entries-updated",
};

interface HistorySourcesStore extends SourceLoads {
  reload: (source: SourceName) => Promise<void>;
  /** Shows the loading state again, then loads every source. */
  retryAll: () => Promise<void>;
}

const initialSources = (): SourceLoads => ({
  captures: { status: "loading" },
  dictations: { status: "loading" },
  typed: { status: "loading" },
});

export const useHistorySourcesStore = create<HistorySourcesStore>()(
  (set, get) => ({
    ...initialSources(),
    reload: async (source) => {
      const load = await LOADERS[source]();
      set({ [source]: load });
    },
    retryAll: async () => {
      set(initialSources());
      await Promise.all(SOURCE_NAMES.map((source) => get().reload(source)));
    },
  })
);

/** Loads every source and keeps it fresh while History is open. */
export const useHistorySources = () => {
  useEffect(() => {
    const { reload } = useHistorySourcesStore.getState();
    for (const source of SOURCE_NAMES) {
      reload(source);
    }
    const unlistenFns = SOURCE_NAMES.map((source) =>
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
  }, []);
};
