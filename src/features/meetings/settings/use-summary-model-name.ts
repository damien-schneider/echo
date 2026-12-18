import { useInvokeOnce } from "@/hooks/use-invoke-once";
import { PolishStatusSchema } from "@/lib/types";

/** Name of the local language model that writes meeting summaries, once known. */
export const useSummaryModelName = () => {
  const { load } = useInvokeOnce("get_polish_status", PolishStatusSchema);
  return load.status === "ready" ? (load.data.model?.name ?? null) : null;
};
