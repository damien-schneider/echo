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
import { formatDownloadProgress } from "@/lib/utils/format";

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
    return { message: "Removing…", tone: "muted" };
  }
  if (isDownloading) {
    return { message: "Downloading…", tone: "muted" };
  }
  const progress = progressStatus(input);
  if (progress) {
    return progress;
  }
  if (activeStatus?.state === "repair") {
    return { message: activeStatus.message, tone: "error" };
  }
  if (!model.is_downloaded && model.partial_download_mb !== null) {
    return { message: "Download paused.", tone: "muted" };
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

/** How much is on disk: live while it downloads, frozen while paused. */
const downloadedPercentage = (
  input: PolishModelRowInput,
  isDownloading: boolean
) => {
  const { model, transfer } = input;
  if (isDownloading) {
    return transfer?.phase === "downloading" ? transfer.percentage : undefined;
  }
  if (!model.is_downloaded && model.partial_download_mb !== null) {
    return (model.partial_download_mb / model.download_size_mb) * 100;
  }
};

/** Download asked for, nothing received yet. */
const isStartingDownload = ({ isSelecting, model }: PolishModelRowInput) =>
  isSelecting && !model.is_downloaded;

/** The line in the action's place: only while bytes move or files are checked. */
const progressLine = (
  percentage: number | undefined,
  isDownloading: boolean,
  isVerifying: boolean
) => {
  if (isDownloading && percentage !== undefined) {
    return { percentage };
  }
  return isVerifying || isDownloading ? { percentage: null } : undefined;
};

const isVerifyingRow = ({
  activeStatus,
  isSelecting,
  model,
  transfer,
}: PolishModelRowInput) =>
  (transfer?.phase === "verifying" && (isSelecting || model.is_downloading)) ||
  activeStatus?.state === "verifying";

/** What one language model row shows: progress, a status line and its one action. */
export const polishModelRowState = (input: PolishModelRowInput) => {
  const isDownloading = isDownloadingRow(input);
  const isVerifying = isVerifyingRow(input);
  const percentage = downloadedPercentage(input, isDownloading);
  const totalMb = input.model.download_size_mb;
  return {
    action: rowAction(input, isDownloading),
    isDownloading,
    isInUse: input.model.is_active && input.model.is_downloaded,
    progress: progressLine(
      percentage,
      isDownloading,
      isVerifying || isStartingDownload(input)
    ),
    status: rowStatus(input, isDownloading),
    transferSpec:
      percentage === undefined
        ? undefined
        : formatDownloadProgress((totalMb * percentage) / 100, totalMb),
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
