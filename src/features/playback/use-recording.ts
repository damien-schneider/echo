import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";

export type Recording =
  | { status: "loading" }
  | { status: "missing" }
  | { duration: number; src: string; status: "ready" };

const recordingSrc = async (fileName: string) =>
  convertFileSrc(
    await invoke<string>("get_audio_file_path", { fileName }),
    "asset"
  );

/** The recording behind a dictation and its length; missing once it was deleted or never written. */
export const useRecording = (fileName: string): Recording => {
  const [recording, setRecording] = useState<Recording>({ status: "loading" });
  useEffect(() => {
    let cancelled = false;
    const probe = new Audio();
    probe.preload = "metadata";
    const settle = (next: Recording) => {
      if (!cancelled) {
        setRecording(next);
      }
    };
    probe.addEventListener("error", () => settle({ status: "missing" }));
    recordingSrc(fileName)
      .then((src) => {
        probe.addEventListener("loadedmetadata", () =>
          settle({
            duration: Number.isFinite(probe.duration) ? probe.duration : 0,
            src,
            status: "ready",
          })
        );
        probe.src = src;
      })
      .catch(() => settle({ status: "missing" }));
    return () => {
      cancelled = true;
      probe.removeAttribute("src");
    };
  }, [fileName]);
  return recording;
};
