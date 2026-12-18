import { useEffect } from "react";
import { useMeetingStore } from "@/stores/meeting-store";

const TICK_MS = 250;

export const useRecordingClock = () => {
  const isRecording = useMeetingStore(
    (state) => state.activity === "recording"
  );
  const setElapsedMs = useMeetingStore((state) => state.setElapsedMs);
  useEffect(() => {
    if (!isRecording) {
      return;
    }
    const startedAt = Date.now() - useMeetingStore.getState().elapsedMs;
    const timer = setInterval(() => {
      setElapsedMs(Date.now() - startedAt);
    }, TICK_MS);
    return () => {
      clearInterval(timer);
    };
  }, [isRecording, setElapsedMs]);
};
