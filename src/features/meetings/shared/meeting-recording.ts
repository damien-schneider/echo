import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import { z } from "zod";
import { useInvokeOnce } from "@/hooks/use-invoke-once";
import { type Load, loaded } from "@/lib/async/load-state";

const MeetingAudioPathSchema = z.string().nullable();

const assetSrc = (path: string | null) =>
  path ? convertFileSrc(path, "asset") : null;

/** Asset URL of a meeting's mixed recording; null when none was kept. */
export const meetingRecordingSrc = async (meetingId: number) =>
  assetSrc(
    MeetingAudioPathSchema.parse(
      await invoke<unknown>("get_meeting_audio_path", { meetingId })
    )
  );

/** A meeting's recording as an asset URL; ready with null when it was not kept. */
export const useMeetingRecording = (meetingId: number): Load<string | null> => {
  const { load } = useInvokeOnce(
    "get_meeting_audio_path",
    MeetingAudioPathSchema,
    { meetingId }
  );
  return load.status === "ready" ? loaded(assetSrc(load.data)) : load;
};

/** Why a meeting has no audio to play, or null when it has (or may still have) some. */
export const missingAudioLabel = (recording: Load<string | null>) => {
  if (recording.status === "error") {
    return "Audio not found";
  }
  return recording.status === "ready" && recording.data === null
    ? "Audio not kept"
    : null;
};
