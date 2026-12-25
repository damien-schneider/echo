import { LivePanel } from "@/features/meetings/live/live-panel";
import { NewMeetingCard } from "@/features/meetings/live/new-meeting-card";
import { PastPreview } from "@/features/meetings/live/past-preview";
import { useMeetingStore } from "@/stores/meeting-store";

export function LivePage() {
  const idle = useMeetingStore((state) => state.activity === "idle");
  if (!idle) {
    return <LivePanel />;
  }
  return (
    <>
      <NewMeetingCard />
      <PastPreview />
    </>
  );
}
