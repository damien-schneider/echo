import { useInvokeOnce } from "@/hooks/use-invoke-once";
import { PolishStatusSchema } from "@/lib/types";

export const useSummaryModelName = () => {
  const { load } = useInvokeOnce("get_polish_status", PolishStatusSchema);
  return load.status === "ready" ? (load.data.model?.name ?? null) : null;
};
