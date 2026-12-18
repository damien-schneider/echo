import { invoke } from "@tauri-apps/api/core";
import { useState } from "react";
import {
  type ModelTransfer,
  type PolishCatalogModel,
  usePolishCatalog,
} from "@/components/settings/models/use-polish-catalog";
import {
  buildStorageEntries,
  type MeetingSource,
  type StorageAction,
  type StorageEntry,
} from "@/features/general/storage/storage-entries";
import {
  diarizationModelId,
  useDiarizationModel,
} from "@/features/model-download/use-diarization-model";
import {
  meetingModelId,
  useMeetingModel,
} from "@/features/model-download/use-meeting-model";
import { dataOr, type Load } from "@/lib/async/load-state";
import { couldnt, DOWNLOAD_FAILED } from "@/lib/copy";
import { TranscriptionModelSizeSchema } from "@/lib/types";
import { errorDetail } from "@/lib/utils";
import { profilesOf, retryProfiles, useModelStore } from "@/stores/model-store";

// The app shell keeps the model store loaded and listening (useModelStoreSync).
const useTranscriptionProfiles = () => ({
  deleteProfile: useModelStore((state) => state.deleteProfile),
  downloadProgress: useModelStore((state) => state.downloadProgress),
  load: useModelStore((state) => state.profiles),
  loadProfiles: useModelStore((state) => state.loadProfiles),
  profiles: useModelStore(profilesOf),
});

const transferPercent = (
  model: PolishCatalogModel,
  transfer: ModelTransfer | undefined
) => {
  if (transfer) {
    return transfer.phase === "downloading" ? transfer.percentage : 100;
  }
  return model.is_downloading ? 0 : null;
};

interface StorageSources {
  models: ReturnType<typeof useTranscriptionProfiles>;
  polish: ReturnType<typeof usePolishCatalog>;
  speakers: ReturnType<typeof useDiarizationModel>;
  voxtral: ReturnType<typeof useMeetingModel>;
}

const meetingSources = ({
  speakers,
  voxtral,
}: StorageSources): MeetingSource[] => [
  {
    id: diarizationModelId,
    name: "Sortformer",
    optional: false,
    progress: speakers.progress?.percentage ?? null,
    role: "Tells speakers apart in Meetings.",
    status: speakers.status,
  },
  {
    id: meetingModelId,
    name: "Voxtral Realtime",
    optional: true,
    progress: voxtral.progress?.percentage ?? null,
    role: "Transcribes meetings live.",
    status: voxtral.status,
  },
];

const storageEntries = (sources: StorageSources) =>
  buildStorageEntries({
    meeting: meetingSources(sources),
    polish: (dataOr(sources.polish.catalog, null)?.models ?? []).map(
      (model) => ({
        downloadingPercent: transferPercent(
          model,
          sources.polish.transfers.get(model.id)
        ),
        id: model.id,
        isActive: model.is_active,
        isDownloaded: model.is_downloaded,
        name: model.name,
        partialMb: model.partial_download_mb,
        sizeMb: model.download_size_mb,
      })
    ),
    transcription: sources.models.profiles.map((profile) => ({
      ...profile,
      downloadingPercent:
        sources.models.downloadProgress.get(profile.size)?.percentage ??
        (profile.is_downloading ? 0 : null),
    })),
  });

/** Storage only fetches files; choosing the model in use stays on its own page. */
const runStorageAction = async (
  { models, polish, speakers, voxtral }: StorageSources,
  entry: StorageEntry,
  action: StorageAction
) => {
  if (entry.kind === "polish") {
    return action === "remove"
      ? polish.run("delete_model", entry.id)
      : invoke("download_language_model", { modelId: entry.id });
  }
  if (entry.kind === "meeting") {
    const model = entry.id === meetingModelId ? voxtral : speakers;
    return action === "remove" ? model.remove() : model.download();
  }
  const size = TranscriptionModelSizeSchema.parse(entry.id);
  if (action === "remove") {
    return models.deleteProfile(size);
  }
  await invoke("download_transcription_profile", { size });
  await models.loadProfiles();
};

/** What a row says after its action failed: our sentence, then the backend's reason. */
export interface RowFailure {
  detail?: string;
  message: string;
}

const rowFailure = (message: string, error: unknown): RowFailure => {
  const detail = errorDetail(error, message);
  return detail === undefined ? { message } : { detail, message };
};

const hookErrors = ({ polish, speakers, voxtral }: StorageSources) => {
  const errors = new Map<string, string | undefined>([
    [meetingModelId, voxtral.error],
    [diarizationModelId, speakers.error],
  ]);
  if (polish.actionError) {
    errors.set(polish.actionError.modelId, polish.actionError.message);
  }
  return errors;
};

/** The first of the model lists that failed to load, with the backend's reason. */
const storageFailure = (
  ...loads: Load<unknown>[]
): { detail?: string } | null => {
  const failed = loads.find((load) => load.status === "error");
  return failed?.status === "error" ? { detail: failed.detail } : null;
};

/** Every model on disk, from all three model sources, with the actions Storage offers. */
export const useStorageEntries = () => {
  const sources: StorageSources = {
    models: useTranscriptionProfiles(),
    polish: usePolishCatalog(),
    speakers: useDiarizationModel(),
    voxtral: useMeetingModel(),
  };
  const { models, polish } = sources;
  const [rowErrors, setRowErrors] = useState(new Map<string, RowFailure>());

  const act = async (entry: StorageEntry, action: StorageAction) => {
    setRowErrors((current) => {
      const next = new Map(current);
      next.delete(entry.id);
      return next;
    });
    try {
      await runStorageAction(sources, entry, action);
    } catch (error) {
      console.error(`Storage ${action} of ${entry.id} failed:`, error);
      const message =
        action === "remove" ? couldnt(`remove ${entry.name}`) : DOWNLOAD_FAILED;
      setRowErrors((current) =>
        new Map(current).set(entry.id, rowFailure(message, error))
      );
    }
  };

  return {
    act,
    entries: storageEntries(sources),
    failure: storageFailure(models.load, polish.catalog),
    isLoading:
      models.load.status === "loading" || polish.catalog.status === "loading",
    retry: () => {
      polish.retry();
      retryProfiles();
    },
    rowError: (entry: StorageEntry): RowFailure | undefined => {
      const hookError = hookErrors(sources).get(entry.id);
      return (
        rowErrors.get(entry.id) ??
        (hookError === undefined ? undefined : { message: hookError })
      );
    },
  };
};
