import {
  type FileTranscriptionItem,
  isFinishedJob,
} from "@/stores/file-transcription-store";

export type JobTone = "progress" | "done" | "problem";

export interface JobLine {
  text: string;
  tone: JobTone;
}

/** The status line under a file: progress, "Saved to History", or what went wrong (worded by the backend). */
export const jobStatusLine = (item: FileTranscriptionItem): JobLine => {
  if (item.status === "error") {
    return { text: item.error ?? item.message, tone: "problem" };
  }
  if (item.status === "complete") {
    return item.error
      ? { text: item.error, tone: "problem" }
      : { text: "Saved to History", tone: "done" };
  }
  return { text: item.message, tone: "progress" };
};

/** "42%", or null while the backend can't tell how far along it is. */
export const jobPercent = (item: FileTranscriptionItem) =>
  item.progress >= 0 && !isFinishedJob(item)
    ? `${Math.round(Math.min(1, item.progress) * 100)}%`
    : null;
