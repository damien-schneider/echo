import { LivePanel } from "@/features/meetings/live/live-panel";
import { NewMeetingCard } from "@/features/meetings/live/new-meeting-card";
import { PastPreview } from "@/features/meetings/live/past-preview";
import { useMeetingStore } from "@/stores/meeting-store";

export const LivePage = () => {
  const idle = useMeetingStore((s) => s.activity === "idle");
  if (!idle) {
    return <LivePanel />;
  }
  return (
    <>
      <NewMeetingCard />
      <PastPreview />
    </>
  );
};
