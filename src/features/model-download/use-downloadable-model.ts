import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { type Dispatch, type SetStateAction, useEffect, useState } from "react";
import { z } from "zod";
import {
  type DownloadProgress,
  DownloadProgressSchema,
} from "@/features/model-download/download-state";
import { couldnt, DOWNLOAD_FAILED } from "@/lib/copy";

const DownloadableModelStatusSchema = z
  .object({
    download_size_mb: z.number().nonnegative(),
    downloaded: z.boolean(),
    downloading: z.boolean(),
    partial_download_mb: z.number().nonnegative().nullable(),
    /** Only models with hardware needs report it (Voxtral needs Apple Silicon). */
    supported: z.boolean().optional(),
  })
  .strict();

export type DownloadableModelStatus = z.infer<
  typeof DownloadableModelStatusSchema
>;

export interface DownloadableModelCommands {
  download: string;
  id: string;
  status: string;
}

const CHECK_FAILED = couldnt("check this model");
const REMOVE_FAILED = couldnt("remove the model");

const readStatus = async (command: string) =>
  DownloadableModelStatusSchema.parse(await invoke<unknown>(command));

const markDownloading =
  (downloading: boolean) =>
  (status: DownloadableModelStatus | null): DownloadableModelStatus | null =>
    status && { ...status, downloaded: false, downloading };

interface ModelEventPorts {
  id: string;
  setError: Dispatch<SetStateAction<string | undefined>>;
  setProgress: Dispatch<SetStateAction<DownloadProgress | undefined>>;
  setStatus: Dispatch<SetStateAction<DownloadableModelStatus | null>>;
  statusCommand: string;
}

const logged = (id: string, reason: unknown) => console.error(`${id}:`, reason);

/** Reads the status once, then follows this model's download events. */
const useModelEvents = (ports: ModelEventPorts) => {
  const { id, setError, setProgress, setStatus, statusCommand } = ports;
  useEffect(() => {
    let stopped = false;
    const refresh = () =>
      readStatus(statusCommand)
        .then((next) => !stopped && setStatus(next))
        .catch((reason: unknown) => {
          logged(id, reason);
          if (!stopped) {
            setError(CHECK_FAILED);
          }
        });
    refresh();
    const subscriptions = [
      listen<unknown>("model-download-progress", (event) => {
        const parsed = DownloadProgressSchema.safeParse(event.payload);
        if (parsed.success && parsed.data.model_id === id) {
          setProgress(parsed.data);
          setStatus(markDownloading(true));
        }
      }),
      listen<unknown>("model-download-complete", (event) => {
        if (event.payload === id) {
          setProgress(undefined);
          refresh();
        }
      }),
      listen<unknown>("model-download-failed", (event) => {
        if (event.payload === id) {
          setProgress(undefined);
          setStatus(markDownloading(false));
          setError(DOWNLOAD_FAILED);
          refresh();
        }
      }),
    ];
    return () => {
      stopped = true;
      for (const subscription of subscriptions) {
        subscription.then((unlisten) => unlisten()).catch(() => undefined);
      }
    };
  }, [id, setError, setProgress, setStatus, statusCommand]);
};

/** A model outside the transcription catalog: its status, live progress, download and removal. */
export const useDownloadableModel = (commands: DownloadableModelCommands) => {
  const [status, setStatus] = useState<DownloadableModelStatus | null>(null);
  const [progress, setProgress] = useState<DownloadProgress>();
  const [error, setError] = useState<string>();
  const { download: downloadCommand, id, status: statusCommand } = commands;
  useModelEvents({ id, setError, setProgress, setStatus, statusCommand });
  const download = async () => {
    setError(undefined);
    setProgress({ downloaded: 0, model_id: id, percentage: 0, total: 0 });
    setStatus(markDownloading(true));
    try {
      await invoke(downloadCommand);
      setStatus(await readStatus(statusCommand));
    } catch (reason) {
      logged(id, reason);
      setProgress(undefined);
      setStatus(markDownloading(false));
      setError(DOWNLOAD_FAILED);
    }
  };
  const remove = async () => {
    setError(undefined);
    try {
      await invoke("delete_model", { modelId: id });
      setStatus(await readStatus(statusCommand));
    } catch (reason) {
      logged(id, reason);
      setError(REMOVE_FAILED);
    }
  };
  return { download, error, progress, remove, status };
};
