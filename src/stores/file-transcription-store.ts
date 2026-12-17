import { z } from "zod";
import { create } from "zustand";

export interface FileTranscriptionItem {
  error?: string;
  fileName: string;
  id: string;
  message: string;
  progress: number;
  status: "extracting" | "processing" | "transcribing" | "complete" | "error";
  text?: string;
  timestamp: number;
}

const FileJobEventSchema = z.object({
  fileName: z.string().nullable(),
  jobId: z.number(),
});

export const FileJobProgressSchema = FileJobEventSchema.extend({
  message: z.string(),
  progress: z.number(),
  status: z.string(),
});

export const FileJobCompletionSchema = FileJobEventSchema.extend({
  text: z.string(),
  warning: z.string().nullable(),
});

export const FileJobFailureSchema = FileJobEventSchema.extend({
  message: z.string(),
});

type FileJobEvent = z.infer<typeof FileJobEventSchema>;
export type FileJobProgress = z.infer<typeof FileJobProgressSchema>;
export type FileJobCompletion = z.infer<typeof FileJobCompletionSchema>;
export type FileJobFailure = z.infer<typeof FileJobFailureSchema>;

interface FileJobsState {
  items: FileTranscriptionItem[];
  latestJobId: number;
}

interface FileTranscriptionStore extends FileJobsState {
  applyCompletion: (event: FileJobCompletion) => void;
  applyFailure: (event: FileJobFailure) => void;
  applyProgress: (event: FileJobProgress) => void;
  clearCompleted: () => void;
  removeItem: (id: string) => void;
}

type JobUpdate = Partial<FileTranscriptionItem> &
  Pick<FileTranscriptionItem, "message" | "status">;

export const isFinishedJob = (item: FileTranscriptionItem) =>
  item.status === "complete" || item.status === "error";

function itemStatusFor(phase: string): FileTranscriptionItem["status"] {
  switch (phase) {
    case "decoding":
      return "extracting";
    case "transcribing":
      return "transcribing";
    default:
      return "processing";
  }
}

function applyToJob(
  state: FileJobsState,
  { fileName, jobId }: FileJobEvent,
  update: JobUpdate
): FileJobsState {
  const id = String(jobId);
  if (jobId > state.latestJobId) {
    const item = {
      fileName: fileName || "Unknown file",
      id,
      progress: 0,
      timestamp: Date.now(),
      ...update,
    };
    return { items: [...state.items, item], latestJobId: jobId };
  }
  return {
    items: state.items.map((item) =>
      item.id === id && !isFinishedJob(item) ? { ...item, ...update } : item
    ),
    latestJobId: state.latestJobId,
  };
}

export const useFileTranscriptionStore = create<FileTranscriptionStore>(
  (set) => ({
    applyCompletion: (event) => {
      set((state) =>
        applyToJob(state, event, {
          error: event.warning ?? undefined,
          message: "Transcription complete!",
          progress: 1.0,
          status: "complete",
          text: event.text,
        })
      );
    },

    applyFailure: (event) => {
      set((state) =>
        applyToJob(state, event, {
          error: event.message,
          message: "Transcription failed",
          status: "error",
        })
      );
    },

    applyProgress: (event) => {
      set((state) =>
        applyToJob(state, event, {
          message: event.message,
          progress: event.progress,
          status: itemStatusFor(event.status),
        })
      );
    },

    clearCompleted: () => {
      set((state) => ({
        items: state.items.filter((item) => !isFinishedJob(item)),
      }));
    },
    items: [],
    latestJobId: 0,

    removeItem: (id) => {
      set((state) => ({
        items: state.items.filter((item) => item.id !== id),
      }));
    },
  })
);
