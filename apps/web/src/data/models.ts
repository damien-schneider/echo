import { systemRequirements } from "@/data/requirements";

export interface ModelChoice {
  id: string;
  isDefault: boolean;
  megabytes: number;
  name: string;
  note: string;
}

export interface ModelJob {
  description: string;
  id: string;
  models: readonly ModelChoice[];
  shortName: string;
  title: string;
}

/** Whisper's language count; the app's picker lists the common ones plus Auto-detect. */
export const whisperLanguageCount = 99;

export const modelJobs = [
  {
    description: "Turns your voice into text. Pick one.",
    id: "dictation",
    models: [
      {
        id: "whisper-small",
        isDefault: false,
        megabytes: 190,
        name: "Small",
        note: "Whisper Small. Fastest, for computers with less memory.",
      },
      {
        id: "whisper-medium",
        isDefault: true,
        megabytes: 574,
        name: "Medium",
        note: "Whisper Large v3 Turbo. The best balance of accuracy and speed.",
      },
      {
        id: "whisper-large",
        isDefault: false,
        megabytes: 1080,
        name: "Large",
        note: "Whisper Large v3. Most accurate, for powerful computers.",
      },
    ],
    shortName: "Dictation",
    title: "Dictation",
  },
  {
    description:
      "Cleans up your text, answers in Chat and writes meeting summaries. Pick one.",
    id: "language",
    models: [
      {
        id: "minicpm",
        isDefault: false,
        megabytes: 1561,
        name: "MiniCPM5-2B",
        note: "The lightest. Thinks on hard questions. English and Chinese.",
      },
      {
        id: "qwen3-4b",
        isDefault: true,
        megabytes: 2497,
        name: "Qwen3 4B",
        note: "The only one that runs voice commands. 119 languages.",
      },
      {
        id: "gemma-4-e2b",
        isDefault: false,
        megabytes: 3428,
        name: "Gemma 4 E2B",
        note: "From Google. Thinks on hard questions. 35 languages.",
      },
      {
        id: "ling-3-tiny",
        isDefault: false,
        megabytes: 4824,
        name: "Ling 3.0 Tiny",
        note: "Quick for its size. Thinks on hard questions.",
      },
    ],
    shortName: "Polish and Chat",
    title: "Polish, Chat and summaries",
  },
  {
    description:
      "Who said what. Live lines come from your dictation model, or faster from Voxtral on Apple Silicon.",
    id: "meetings",
    models: [
      {
        id: "sortformer",
        isDefault: true,
        megabytes: 470,
        name: "Sortformer",
        note: "Tells up to four voices apart. Meetings need it.",
      },
      {
        id: "voxtral-realtime",
        isDefault: false,
        megabytes: 2831,
        name: "Voxtral Realtime",
        note: `Faster, more accurate live transcript. Needs ${systemRequirements.voxtral}.`,
      },
    ],
    shortName: "Meetings",
    title: "Meetings",
  },
] as const satisfies readonly ModelJob[];

export type ModelId = (typeof modelJobs)[number]["models"][number]["id"];

export function defaultMegabytes(job: ModelJob) {
  return job.models
    .filter((model) => model.isDefault)
    .reduce((total, model) => total + model.megabytes, 0);
}

export const totalDefaultMegabytes = modelJobs.reduce(
  (total, job) => total + defaultMegabytes(job),
  0
);

export const dictationDefaultMegabytes = defaultMegabytes(modelJobs[0]);

export function findModel(id: ModelId) {
  for (const job of modelJobs) {
    const model = job.models.find((candidate) => candidate.id === id);
    if (model) {
      return model;
    }
  }
  return null;
}

export function formatMegabytes(megabytes: number) {
  return megabytes < 1000
    ? `${megabytes} MB`
    : `${(megabytes / 1000).toFixed(1)} GB`;
}
