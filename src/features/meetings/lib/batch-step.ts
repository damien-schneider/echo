import type {
  Meeting,
  MeetingBatchProgress,
  StreamingSource,
} from "@/lib/types";

const STEPS_PER_SOURCE = 2;

const SOURCE_NAMES = {
  mic: "your mic",
  system: "the call",
} as const satisfies Record<StreamingSource, string>;

export interface BatchStep {
  label: string;
  percent: number | null;
  step: number;
  total: number;
}

export const recordedSources = (
  meeting: Pick<Meeting, "mic_file_name" | "system_file_name">
): StreamingSource[] => {
  const sources: StreamingSource[] = [];
  if (meeting.mic_file_name) {
    sources.push("mic");
  }
  if (meeting.system_file_name) {
    sources.push("system");
  }
  return sources;
};

const stepsDone = (progress: MeetingBatchProgress | null | undefined) => {
  if (!progress || progress.phase === "diarizing") {
    return 0;
  }
  return progress.phase === "transcribing" ? 1 : STEPS_PER_SOURCE;
};

const percentOf = (progress: MeetingBatchProgress) =>
  progress.chunks_total > 0
    ? Math.min(
        100,
        Math.round((progress.chunks_done / progress.chunks_total) * 100)
      )
    : null;

const sourceStep = (
  source: StreamingSource,
  progress: MeetingBatchProgress | null | undefined
) => {
  if (progress?.phase === "transcribing") {
    return {
      label: `Transcribing ${SOURCE_NAMES[source]}…`,
      percent: percentOf(progress),
    };
  }
  if (progress?.phase === "diarizing") {
    return { label: "Identifying speakers…", percent: null };
  }
  return { label: "Preparing the transcript…", percent: null };
};

/** Where the post-meeting pass is: each track detects speakers, then transcribes. */
export const batchStep = (
  progress: Record<string, MeetingBatchProgress | null>,
  sources: readonly StreamingSource[]
): BatchStep => {
  const total = Math.max(1, sources.length) * STEPS_PER_SOURCE;
  let completed = 0;
  for (const source of sources) {
    const done = stepsDone(progress[source]);
    if (done < STEPS_PER_SOURCE) {
      return {
        ...sourceStep(source, progress[source]),
        step: completed + done + 1,
        total,
      };
    }
    completed += done;
  }
  return {
    label: "Saving the transcript…",
    percent: null,
    step: total,
    total,
  };
};
