import type {
  LocalModelAction,
  LocalModelError,
  ModelTransfer,
  PolishCatalog,
  PolishCatalogModel,
} from "@/components/settings/models/use-polish-catalog";
import {
  type ModelActionPresentation,
  modelActionPresentation,
} from "@/features/model-download/download-state";
import type { PolishStatus } from "@/lib/types";
import { formatModelSize } from "@/lib/utils/format";

const SETUP_MESSAGES = {
  loading: "Checking and loading…",
  preparing: "Preparing…",
  verifying: "Verifying model files…",
} as const;

export interface PolishModelRowInput {
  activeStatus?: PolishStatus;
  error?: string;
  isBusy: boolean;
  isDeleting: boolean;
  isRepairing: boolean;
  isSelecting: boolean;
  model: PolishCatalogModel;
  transfer?: ModelTransfer;
}

export interface PolishModelRowStatus {
  message: string;
  tone: "error" | "muted";
}

export type PolishModelRowAction =
  | { kind: "none" }
  | { kind: "repair" }
  | ({ kind: "model" } & ModelActionPresentation);

const isSettingUp = (state: PolishStatus["state"] | undefined) =>
  state === "loading" ||
  state === "preparing" ||
  state === "verifying" ||
  state === "downloading";

const isDownloadingRow = ({
  activeStatus,
  isSelecting,
  model,
  transfer,
}: PolishModelRowInput) =>
  transfer?.phase !== "verifying" &&
  (model.is_downloading ||
    activeStatus?.state === "downloading" ||
    (isSelecting && !model.is_downloaded && transfer?.phase === "downloading"));

const progressStatus = (
  input: PolishModelRowInput
): PolishModelRowStatus | undefined => {
  const { activeStatus, isRepairing, isSelecting, model, transfer } = input;
  if (
    transfer?.phase === "verifying" &&
    (isSelecting || model.is_downloading)
  ) {
    return { message: SETUP_MESSAGES.verifying, tone: "muted" };
  }
  const state = activeStatus?.state;
  if (state === "loading" || state === "preparing" || state === "verifying") {
    return { message: SETUP_MESSAGES[state], tone: "muted" };
  }
  if (isRepairing) {
    return { message: "Preparing repair…", tone: "muted" };
  }
  if (isSelecting) {
    return {
      message: model.is_downloaded
        ? SETUP_MESSAGES.loading
        : SETUP_MESSAGES.preparing,
      tone: "muted",
    };
  }
};

const rowStatus = (
  input: PolishModelRowInput,
  isDownloading: boolean
): PolishModelRowStatus | undefined => {
  const { activeStatus, error, isDeleting, model } = input;
  if (error) {
    return { message: error, tone: "error" };
  }
  if (isDeleting) {
    return { message: "Deleting…", tone: "muted" };
  }
  if (isDownloading) {
    return;
  }
  const progress = progressStatus(input);
  if (progress) {
    return progress;
  }
  if (activeStatus?.state === "repair") {
    return { message: activeStatus.message, tone: "error" };
  }
  if (!model.is_downloaded && model.partial_download_mb !== null) {
    return {
      message: `${formatModelSize(model.partial_download_mb)} of ${formatModelSize(model.download_size_mb)} downloaded`,
      tone: "muted",
    };
  }
};

const rowAction = (
  input: PolishModelRowInput,
  isDownloading: boolean
): PolishModelRowAction => {
  const { activeStatus, isBusy, isRepairing, isSelecting, model } = input;
  if (!isDownloading && (isRepairing || isSelecting || model.is_downloading)) {
    return { kind: "none" };
  }
  if (!isDownloading && activeStatus?.state === "repair") {
    return { kind: "repair" };
  }
  const presentation = modelActionPresentation({
    hasPartialDownload: model.partial_download_mb !== null,
    isActive: model.is_active && !isDownloading,
    isBusy,
    isDownloaded: model.is_downloaded,
    isDownloading,
  });
  return presentation.show
    ? { kind: "model", ...presentation }
    : { kind: "none" };
};

/** What one language model row shows: progress, a status line and its one action. */
export const polishModelRowState = (input: PolishModelRowInput) => {
  const isDownloading = isDownloadingRow(input);
  return {
    action: rowAction(input, isDownloading),
    download:
      isDownloading && input.transfer?.phase === "downloading"
        ? { percentage: input.transfer.percentage }
        : undefined,
    isDownloading,
    isInUse: input.model.is_active && input.model.is_downloaded,
    isVerifying:
      (input.transfer?.phase === "verifying" &&
        (input.isSelecting || input.model.is_downloading)) ||
      input.activeStatus?.state === "verifying",
    status: rowStatus(input, isDownloading),
  };
};

interface PolishCatalogRowsOptions {
  action?: LocalModelAction;
  actionError?: LocalModelError;
  catalog: PolishCatalog;
  catalogError?: string;
  status: PolishStatus;
  transfers: ReadonlyMap<string, ModelTransfer>;
}

const activeStatusOf = ({
  action,
  catalog,
  status,
}: PolishCatalogRowsOptions) => {
  const activeModel = catalog.models.find((model) => model.is_active);
  const switchingToModelId =
    action?.command === "select_polish_model"
      ? action.modelId
      : catalog.selecting_model_id;
  const followsActive =
    (!status.model || status.model.id === activeModel?.id) &&
    (!switchingToModelId || switchingToModelId === activeModel?.id);
  return followsActive ? status : undefined;
};

/** Row inputs for every catalog model; the whole list is busy while any model changes. */
export const polishCatalogRows = (
  options: PolishCatalogRowsOptions
): PolishModelRowInput[] => {
  const { action, actionError, catalog, catalogError, transfers } = options;
  const activeStatus = activeStatusOf(options);
  const isBusy = Boolean(
    action ||
      catalogError ||
      catalog.selecting_model_id ||
      catalog.models.some((model) => model.is_downloading) ||
      isSettingUp(activeStatus?.state)
  );
  return catalog.models.map((model) => {
    const isActionOn = (command: LocalModelAction["command"]) =>
      action?.modelId === model.id && action.command === command;
    return {
      activeStatus: model.is_active ? activeStatus : undefined,
      error:
        actionError?.modelId === model.id ? actionError.message : undefined,
      isBusy,
      isDeleting: isActionOn("delete_model"),
      isRepairing: isActionOn("repair_polish_model"),
      isSelecting:
        isActionOn("select_polish_model") ||
        (catalog.selecting_model_id === model.id &&
          action?.command !== "delete_model"),
      model,
      transfer: transfers.get(model.id),
    };
  });
};
