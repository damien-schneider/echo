import { invoke } from "@tauri-apps/api/core";
import type {
  StorageAction,
  StorageEntry,
} from "@/features/general/storage/storage-entries";
import {
  type TranscriptionModelSize,
  TranscriptionModelSizeSchema,
} from "@/lib/types";

interface DownloadableModel {
  download: () => Promise<unknown>;
  remove: () => Promise<unknown>;
}

export interface StorageActors {
  deleteProfile: (size: TranscriptionModelSize) => Promise<unknown>;
  loadProfiles: () => Promise<unknown>;
  meetingModel: (id: string) => DownloadableModel;
  removeLanguageModel: (id: string) => Promise<unknown>;
}

type Run = (actors: StorageActors, id: string) => Promise<unknown>;

const sizeOf = (id: string) => TranscriptionModelSizeSchema.parse(id);

const downloadProfile: Run = async ({ loadProfiles }, id) => {
  await invoke("download_transcription_profile", { size: sizeOf(id) });
  await loadProfiles();
};

const downloadLanguageModel: Run = (_actors, id) =>
  invoke("download_language_model", { modelId: id });

const meetingDownload: Run = ({ meetingModel }, id) =>
  meetingModel(id).download();

// Storage only fetches files; choosing the model in use stays on its own page.
const ACTIONS: Record<StorageEntry["kind"], Record<StorageAction, Run>> = {
  meeting: {
    download: meetingDownload,
    remove: ({ meetingModel }, id) => meetingModel(id).remove(),
    resume: meetingDownload,
  },
  polish: {
    download: downloadLanguageModel,
    remove: ({ removeLanguageModel }, id) => removeLanguageModel(id),
    resume: downloadLanguageModel,
  },
  transcription: {
    download: downloadProfile,
    remove: ({ deleteProfile }, id) => deleteProfile(sizeOf(id)),
    resume: downloadProfile,
  },
};

export const runStorageAction = (
  actors: StorageActors,
  entry: Pick<StorageEntry, "id" | "kind">,
  action: StorageAction
) => ACTIONS[entry.kind][action](actors, entry.id);
