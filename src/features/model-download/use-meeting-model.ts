import { useDownloadableModel } from "@/features/model-download/use-downloadable-model";

export const meetingModelId = "meeting-voxtral-realtime";

const VOXTRAL_COMMANDS = {
  download: "download_meeting_model",
  id: meetingModelId,
  status: "get_meeting_model_status",
};

/** Voxtral Realtime, the live meeting transcription model. */
export const useMeetingModel = () => useDownloadableModel(VOXTRAL_COMMANDS);
