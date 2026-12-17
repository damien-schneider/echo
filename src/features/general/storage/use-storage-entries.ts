import { useEffect, useState } from "react";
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
import { TranscriptionModelSizeSchema } from "@/lib/types";
import { errorMessage } from "@/lib/utils";
import { useModelStore } from "@/stores/model-store";

const useTranscriptionProfiles = () => {
  const initialize = useModelStore((state) => state.initialize);
  const setupListeners = useModelStore((state) => state.setupListeners);
  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;
    initialize();
    setupListeners().then((unlisten) => {
      if (cancelled) {
        unlisten();
      } else {
        stop = unlisten;
      }
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [initialize, setupListeners]);
  return {
    deleteProfile: useModelStore((state) => state.deleteProfile),
    downloadProgress: useModelStore((state) => state.downloadProgress),
    error: useModelStore((state) => state.error),
    initialize,
    profiles: useModelStore((state) => state.profiles),
    selectProfile: useModelStore((state) => state.selectProfile),
  };
};

const transferPercent = (
  model: PolishCatalogModel,
  transfer: ModelTransfer | undefined
) => {
  if (transfer) {
    return transfer.phase === "downloading" ? transfer.percentage : 100;
  }
  return model.is_downloading ? 0 : null;
};

/** Every model on disk, from all three model sources, with the actions Storage offers. */
export const useStorageEntries = () => {
  const models = useTranscriptionProfiles();
  const polish = usePolishCatalog();
  const voxtral = useMeetingModel();
  const speakers = useDiarizationModel();
  const [rowErrors, setRowErrors] = useState(new Map<string, string>());

  const meeting: MeetingSource[] = [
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
  const entries = buildStorageEntries({
    meeting,
    polish: (polish.catalog?.models ?? []).map((model) => ({
      downloadingPercent: transferPercent(
        model,
        polish.transfers.get(model.id)
      ),
      id: model.id,
      isActive: model.is_active,
      isDownloaded: model.is_downloaded,
      name: model.name,
      partialMb: model.partial_download_mb,
      sizeMb: model.download_size_mb,
    })),
    transcription: models.profiles.map((profile) => ({
      ...profile,
      downloadingPercent:
        models.downloadProgress.get(profile.size)?.percentage ??
        (profile.is_downloading ? 0 : null),
    })),
  });

  const command = (entry: StorageEntry, action: StorageAction) => {
    if (entry.kind === "polish") {
      return action === "remove"
        ? polish.run("delete_model", entry.id)
        : polish.run("select_polish_model", entry.id);
    }
    if (entry.kind === "meeting") {
      const model = entry.id === meetingModelId ? voxtral : speakers;
      return action === "remove" ? model.remove() : model.download();
    }
    const size = TranscriptionModelSizeSchema.parse(entry.id);
    return action === "remove"
      ? models.deleteProfile(size)
      : models.selectProfile(size);
  };

  const act = async (entry: StorageEntry, action: StorageAction) => {
    setRowErrors((current) => {
      const next = new Map(current);
      next.delete(entry.id);
      return next;
    });
    try {
      await command(entry, action);
    } catch (error) {
      const message = errorMessage(error, "Something went wrong. Try again.");
      setRowErrors((current) => new Map(current).set(entry.id, message));
    }
  };

  const hookErrors = new Map<string, string | undefined>([
    [meetingModelId, voxtral.error],
    [diarizationModelId, speakers.error],
  ]);
  if (polish.actionError) {
    hookErrors.set(polish.actionError.modelId, polish.actionError.message);
  }
  const rowError = (entry: StorageEntry) =>
    rowErrors.get(entry.id) ?? hookErrors.get(entry.id);

  return {
    act,
    entries,
    error: models.error ?? polish.catalogError ?? null,
    isLoading:
      (models.profiles.length === 0 && models.error === null) ||
      (polish.catalog === undefined && polish.catalogError === undefined),
    retry: () => {
      polish.retry();
      models.initialize();
    },
    rowError,
  };
};
