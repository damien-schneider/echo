import { listen } from "@tauri-apps/api/event";
import { useEffect } from "react";
import type { z } from "zod";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { listenCancellable } from "@/lib/tauri-listener";
import {
  FileJobCompletionSchema,
  FileJobFailureSchema,
  type FileJobProgress,
  FileJobProgressSchema,
  useFileTranscriptionStore,
} from "@/stores/file-transcription-store";

const listenParsed = <T>(
  event: string,
  schema: z.ZodType<T>,
  handle: (payload: T) => void
) =>
  listenCancellable(() =>
    listen<unknown>(event, ({ payload }) => {
      const parsed = schema.safeParse(payload);
      if (parsed.success) {
        handle(parsed.data);
      }
    })
  );

const applyProgress = (payload: FileJobProgress) => {
  const store = useFileTranscriptionStore.getState();
  if (payload.jobId > store.latestJobId) {
    useNavigationStore.getState().openPage("history", "files");
  }
  store.applyProgress(payload);
};

export function useFileTranscriptionListener() {
  useEffect(() => {
    const unlistenFns = [
      listenParsed(
        "file-transcription-progress",
        FileJobProgressSchema,
        applyProgress
      ),
      listenParsed("transcription-complete", FileJobCompletionSchema, (event) =>
        useFileTranscriptionStore.getState().applyCompletion(event)
      ),
      listenParsed("file-transcription-error", FileJobFailureSchema, (event) =>
        useFileTranscriptionStore.getState().applyFailure(event)
      ),
    ];

    return () => {
      for (const unlisten of unlistenFns) {
        unlisten();
      }
    };
  }, []);
}
