import {
  type FileTranscriptionItem,
  isFinishedJob,
} from "@/stores/file-transcription-store";

export type JobTone = "progress" | "done" | "problem";

const FAILURE_COPY: readonly [RegExp, string][] = [
  [
    /ffmpeg/i,
    "Couldn’t extract the audio. Install FFmpeg, then drop it again.",
  ],
  [/no speech detected|no audible content/i, "No speech in this file."],
  [
    /file not found/i,
    "The file was moved or deleted before Echo could read it.",
  ],
  [
    /failed to decode audio/i,
    "Couldn’t read this audio. Try a WAV, MP3 or M4A copy.",
  ],
];

/** A failure in words a person can act on; unknown failures keep the backend's reason. */
export const failureCopy = (reason: string) =>
  FAILURE_COPY.find(([pattern]) => pattern.test(reason))?.[1] ?? reason;

const tidyEllipsis = (message: string) => message.replaceAll("...", "…");

export interface JobLine {
  text: string;
  tone: JobTone;
}

/** The status line under a file: progress, "Saved to History", or what went wrong. */
export const jobStatusLine = (item: FileTranscriptionItem): JobLine => {
  if (item.status === "error") {
    return { text: failureCopy(item.error ?? item.message), tone: "problem" };
  }
  if (item.status === "complete") {
    return item.error
      ? { text: item.error, tone: "problem" }
      : { text: "Saved to History", tone: "done" };
  }
  return { text: tidyEllipsis(item.message), tone: "progress" };
};

/** "42%", or null while the backend can't tell how far along it is. */
export const jobPercent = (item: FileTranscriptionItem) =>
  item.progress >= 0 && !isFinishedJob(item)
    ? `${Math.round(Math.min(1, item.progress) * 100)}%`
    : null;
