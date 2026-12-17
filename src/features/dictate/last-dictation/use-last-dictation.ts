import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { useEffect, useEffectEvent, useState } from "react";
import { z } from "zod";
import { recordingPeaks } from "@/features/dictate/last-dictation/recording-peaks";
import { listenCancellable } from "@/lib/tauri-listener";

const WAVEFORM_BARS = 36;

const LatestEntrySchema = z
  .array(
    z
      .object({
        file_name: z.string(),
        id: z.number(),
        post_processed_text: z.string().nullish(),
        transcription_text: z.string(),
      })
      .loose()
  )
  .transform((entries) => entries.at(0) ?? null);

export type LastDictation =
  | { status: "loading" }
  | { status: "none" }
  | { id: number; src: string; status: "ready"; text: string };

const loadLastDictation = async (): Promise<LastDictation> => {
  const latest = LatestEntrySchema.parse(await invoke("get_history_entries"));
  if (!latest) {
    return { status: "none" };
  }
  const path = await invoke<string>("get_audio_file_path", {
    fileName: latest.file_name,
  });
  return {
    id: latest.id,
    src: convertFileSrc(path, "asset"),
    status: "ready",
    text: latest.post_processed_text || latest.transcription_text,
  };
};

/** Newest history entry with a playable recording; "none" when there is none to play. */
export const useLastDictation = () => {
  const [lastDictation, setLastDictation] = useState<LastDictation>({
    status: "loading",
  });
  const refresh = useEffectEvent(async () => {
    try {
      setLastDictation(await loadLastDictation());
    } catch {
      setLastDictation({ status: "none" });
    }
  });
  useEffect(() => {
    refresh();
    return listenCancellable(() => listen("history-updated", () => refresh()));
  }, []);
  return lastDictation;
};

const decodePeaks = async (src: string) => {
  const response = await fetch(src);
  const context = new AudioContext();
  try {
    const audio = await context.decodeAudioData(await response.arrayBuffer());
    return recordingPeaks(audio.getChannelData(0), WAVEFORM_BARS);
  } finally {
    context.close();
  }
};

/** Bar levels read from the recording itself; empty while decoding or when it can't be read. */
export const useRecordingPeaks = (src: string) => {
  const [peaks, setPeaks] = useState<{ levels: number[]; src: string }>();
  useEffect(() => {
    let current = true;
    decodePeaks(src)
      .then((levels) => {
        if (current) {
          setPeaks({ levels, src });
        }
      })
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [src]);
  return peaks?.src === src ? peaks.levels : [];
};
