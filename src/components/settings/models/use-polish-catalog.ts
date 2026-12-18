import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { type Dispatch, type SetStateAction, useEffect, useState } from "react";
import { z } from "zod";
import { DownloadProgressSchema } from "@/features/model-download/download-state";
import { subscribeEventListeners } from "@/features/overlay-controls/runtime/event-subscription";
import {
  dataOr,
  LOADING,
  type Load,
  loadFailed,
  readCommand,
  settle,
} from "@/lib/async/load-state";
import { couldnt, DOWNLOAD_FAILED } from "@/lib/copy";

const HTTPS = /^https$/;
const LanguageSourceSchema = z.url({ protocol: HTTPS });

const LanguageSupportSchema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("listed"),
      languages: z.array(z.string().regex(/^[a-z]{2,3}$/)).nonempty(),
      source: LanguageSourceSchema,
    })
    .strict(),
  z
    .object({
      at_least: z.boolean(),
      count: z.number().int().positive(),
      includes_dialects: z.boolean(),
      kind: z.literal("count"),
      source: LanguageSourceSchema,
    })
    .strict(),
  z.object({ kind: z.literal("undocumented") }).strict(),
]);

export type LanguageSupport = z.infer<typeof LanguageSupportSchema>;

const PolishCatalogModelSchema = z
  .object({
    description: z.string(),
    download_size_mb: z.number().positive(),
    id: z.string(),
    is_active: z.boolean(),
    is_downloaded: z.boolean(),
    is_downloading: z.boolean(),
    languages: LanguageSupportSchema,
    memory_mb: z.number().positive().nullable(),
    name: z.string(),
    partial_download_mb: z.number().nonnegative().nullable(),
    supports_thinking: z.boolean(),
    supports_voice_commands: z.boolean(),
  })
  .strict();

const PolishCatalogSchema = z
  .object({
    models: z.array(PolishCatalogModelSchema).nonempty(),
    selecting_model_id: z.string().nullable(),
  })
  .strict();

export type PolishCatalogModel = z.infer<typeof PolishCatalogModelSchema>;
export type PolishCatalog = z.infer<typeof PolishCatalogSchema>;

export type ModelTransfer =
  | { phase: "downloading"; percentage: number }
  | { phase: "verifying" };

const verifyingTransfer: ModelTransfer = { phase: "verifying" };

type ModelCommand =
  | "select_polish_model"
  | "repair_polish_model"
  | "delete_model";

export interface LocalModelAction {
  command: ModelCommand;
  modelId: string;
}

export interface LocalModelError {
  message: string;
  modelId: string;
}

interface CatalogPorts {
  setCatalog: (catalog: Load<PolishCatalog>) => void;
  setTransfers: Dispatch<SetStateAction<Map<string, ModelTransfer>>>;
}

const withTransfer = (
  previous: Map<string, ModelTransfer>,
  modelId: string,
  transfer?: ModelTransfer
) => {
  if (previous.get(modelId) === transfer) {
    return previous;
  }
  const next = new Map(previous);
  if (transfer) {
    next.set(modelId, transfer);
  } else {
    next.delete(modelId);
  }
  return next;
};

/** Reads the catalog; a newer read silences any older one still in flight. */
const createCatalogStore = (ports: CatalogPorts) => {
  let latestRead: AbortController | null = null;
  const refresh = async () => {
    latestRead?.abort();
    const read = new AbortController();
    latestRead = read;
    const catalog = await settle(() =>
      readCommand("get_polish_models", PolishCatalogSchema)
    );
    if (!read.signal.aborted) {
      ports.setCatalog(catalog);
    }
  };
  return {
    abortRead: () => latestRead?.abort(),
    refresh,
    reportWatchFailure: (error: unknown) => ports.setCatalog(loadFailed(error)),
    updateTransfer: (modelId: string, transfer?: ModelTransfer) =>
      ports.setTransfers((previous) =>
        withTransfer(previous, modelId, transfer)
      ),
  };
};

type CatalogStore = ReturnType<typeof createCatalogStore>;

const catalogRegistrations = (
  store: CatalogStore,
  isCancelled: () => boolean
) => {
  const setTransfer = (modelId: string, transfer?: ModelTransfer) => {
    if (!isCancelled()) {
      store.updateTransfer(modelId, transfer);
    }
  };
  const progress = (event: string, phase: ModelTransfer["phase"]) =>
    listen<unknown>(event, ({ payload }) => {
      const parsed = DownloadProgressSchema.safeParse(payload);
      if (parsed.success) {
        setTransfer(
          parsed.data.model_id,
          phase === "downloading"
            ? { percentage: parsed.data.percentage, phase }
            : verifyingTransfer
        );
      }
    });
  const transferEnd = (event: string) =>
    listen<unknown>(event, ({ payload }) => {
      if (!isCancelled() && typeof payload === "string") {
        setTransfer(payload);
        store.refresh();
      }
    });
  return [
    () =>
      listen("polish-models-changed", () => {
        if (!isCancelled()) {
          store.refresh();
        }
      }),
    () => progress("model-download-progress", "downloading"),
    () => progress("model-verification-progress", "verifying"),
    () =>
      listen<unknown>("model-verification-started", ({ payload }) => {
        if (typeof payload === "string") {
          setTransfer(payload, verifyingTransfer);
        }
      }),
    () => transferEnd("model-download-complete"),
    () => transferEnd("model-download-failed"),
  ];
};

const useCatalogEvents = (store: CatalogStore, retrySignal: AbortSignal) => {
  useEffect(() => {
    const lifecycle = new AbortController();
    const isCancelled = () => lifecycle.signal.aborted || retrySignal.aborted;
    const subscription = subscribeEventListeners({
      afterSubscribe: store.refresh,
      isCancelled,
      registrations: catalogRegistrations(store, isCancelled),
    });
    subscription.catch((error) => {
      if (!isCancelled()) {
        store.reportWatchFailure(error);
      }
    });
    return () => {
      lifecycle.abort();
      store.abortRead();
      subscription.then(
        (stop) => stop(),
        () => undefined
      );
    };
  }, [store, retrySignal]);
};

/** Selecting a model that isn't on disk yet downloads it first. */
const actionFailure = (
  command: ModelCommand,
  model: PolishCatalogModel | undefined
) => {
  if (command === "repair_polish_model") {
    return couldnt("repair the language model");
  }
  return model?.is_downloaded
    ? couldnt(`switch to ${model.name}`)
    : DOWNLOAD_FAILED;
};

const useCatalogCommands = (
  store: CatalogStore,
  catalog: Load<PolishCatalog>
) => {
  const [action, setAction] = useState<LocalModelAction>();
  const [actionError, setActionError] = useState<LocalModelError>();
  const run = async (command: ModelCommand, modelId: string) => {
    setAction({ command, modelId });
    setActionError(undefined);
    store.updateTransfer(modelId);
    try {
      await invoke(
        command,
        command === "repair_polish_model" ? undefined : { modelId }
      );
    } catch (error) {
      if (command === "delete_model") {
        throw error;
      }
      console.error(`${command} failed:`, error);
      setActionError({
        message: actionFailure(
          command,
          dataOr(catalog, null)?.models.find((model) => model.id === modelId)
        ),
        modelId,
      });
    } finally {
      store.updateTransfer(modelId);
      await store.refresh();
      setAction(undefined);
    }
  };
  return { action, actionError, run };
};

export const usePolishCatalog = () => {
  const [catalog, setCatalog] = useState<Load<PolishCatalog>>(LOADING);
  const [retrySignal, setRetrySignal] = useState(() => new AbortController());
  const [transfers, setTransfers] = useState(
    () => new Map<string, ModelTransfer>()
  );
  const [store] = useState(() =>
    createCatalogStore({ setCatalog, setTransfers })
  );
  useCatalogEvents(store, retrySignal.signal);
  const { action, actionError, run } = useCatalogCommands(store, catalog);
  return {
    action,
    actionError,
    catalog,
    retry: () => {
      setCatalog(LOADING);
      retrySignal.abort();
      setRetrySignal(new AbortController());
    },
    run,
    transfers,
  };
};
