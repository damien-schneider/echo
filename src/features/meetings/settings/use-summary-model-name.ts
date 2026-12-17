import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import { PolishStatusSchema } from "@/lib/types";

/** Name of the local language model that writes meeting summaries, once known. */
export const useSummaryModelName = () => {
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    invoke<unknown>("get_polish_status")
      .then((payload) => {
        const status = PolishStatusSchema.safeParse(payload);
        if (!cancelled && status.success) {
          setName(status.data.model?.name ?? null);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);
  return name;
};
