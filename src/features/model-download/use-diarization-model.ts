import { useDownloadableModel } from "@/features/model-download/use-downloadable-model";

export const diarizationModelId = "diarization-sortformer";

const SORTFORMER_COMMANDS = {
  download: "download_diarization_model",
  id: diarizationModelId,
  status: "get_diarization_status",
};

/** Sortformer, which tells meeting speakers apart. */
export const useDiarizationModel = () =>
  useDownloadableModel(SORTFORMER_COMMANDS);
