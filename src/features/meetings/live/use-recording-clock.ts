import { useEffect } from "react";
import { useMeetingStore } from "@/stores/meeting-store";

const TICK_MS = 250;

/** Advances the store's elapsed time while a meeting records. */
export const useRecordingClock = () => {
  const isRecording = useMeetingStore((s) => s.activity === "recording");
  const setElapsedMs = useMeetingStore((s) => s.setElapsedMs);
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
