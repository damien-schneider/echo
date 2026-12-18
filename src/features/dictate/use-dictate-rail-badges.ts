import { useEffect } from "react";
import { useDictateReadiness } from "@/features/dictate/setup/use-setup-state";
import { useNavigationStore } from "@/features/navigation/navigation-store";

/** Red dots on the stages that still need setup; the microphone step sits on Record itself. */
export const useDictateRailBadges = () => {
  const { model, readiness } = useDictateReadiness();
  const modelAlert = readiness.model === "missing" && !model.downloading;
  const accessibilityAlert = readiness.accessibility === "missing";
  useEffect(() => {
    const { setRailBadge } = useNavigationStore.getState();
    setRailBadge("dictate", "transcribe", modelAlert ? { alert: true } : null);
    setRailBadge(
      "dictate",
      "paste",
      accessibilityAlert ? { alert: true } : null
    );
  }, [modelAlert, accessibilityAlert]);
};
