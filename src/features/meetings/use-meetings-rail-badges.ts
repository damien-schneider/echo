import { useEffect } from "react";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { meetingsOf, useMeetingStore } from "@/stores/meeting-store";

const publishRailBadges = () => {
  const { setRailBadge } = useNavigationStore.getState();
  const state = useMeetingStore.getState();
  const pastCount = meetingsOf(state).filter(
    (meeting) => meeting.status !== "recording"
  ).length;
  setRailBadge(
    "meetings",
    "live",
    state.activity === "recording" ? { alert: true } : null
  );
  setRailBadge("meetings", "past", pastCount > 0 ? { count: pastCount } : null);
};

/** Rail marks: a red dot on Live while recording, the count of past meetings. */
export const useMeetingsRailBadges = () => {
  useEffect(() => {
    publishRailBadges();
    return useMeetingStore.subscribe(publishRailBadges);
  }, []);
};
