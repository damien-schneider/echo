import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { useEffect, useEffectEvent, useState } from "react";
import { z } from "zod";
import { listenCancellable } from "@/lib/tauri-listener";

const LatestEntrySchema = z
  .array(
    z
      .object({
        file_name: z.string(),
        id: z.number(),
      })
      .loose()
  )
  .transform((entries) => entries.at(0) ?? null);

export type LastDictation =
  | { status: "loading" }
  | { status: "none" }
  | { status: "error" }
  | { fileName: string; id: number; status: "ready" };

const loadLastDictation = async (): Promise<LastDictation> => {
  const latest = LatestEntrySchema.parse(await invoke("get_history_entries"));
  if (!latest) {
    return { status: "none" };
  }
  return { fileName: latest.file_name, id: latest.id, status: "ready" };
};

/** Newest history entry, kept current as dictations come in; `retry` loads it again. */
export const useLastDictation = () => {
  const [lastDictation, setLastDictation] = useState<LastDictation>({
    status: "loading",
  });
  const load = async () => {
    try {
      setLastDictation(await loadLastDictation());
    } catch {
      setLastDictation({ status: "error" });
    }
  };
  const refresh = useEffectEvent(load);
  useEffect(() => {
    refresh();
    return listenCancellable(() => listen("history-updated", () => refresh()));
  }, []);
  const retry = () => {
    setLastDictation({ status: "loading" });
    return load();
  };
  return { lastDictation, retry };
};
