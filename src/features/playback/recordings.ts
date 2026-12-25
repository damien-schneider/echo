import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import { useEffect } from "react";
import { z } from "zod";
import { create } from "zustand";

const AudioPathSchema = z.string();

const recordingSrc = async (fileName: string) =>
  convertFileSrc(
    AudioPathSchema.parse(
      await invoke<unknown>("get_audio_file_path", { fileName })
    ),
    "asset"
  );

export type RecordingInfo =
  | { status: "missing" }
  | { duration: number; src: string; status: "ready" };

interface RecordingInfoStore {
  /** By file name; absent until probed. */
  infos: Record<string, RecordingInfo>;
}

export const useRecordingInfoStore = create<RecordingInfoStore>()(() => ({
  infos: {},
}));

const PROBE_TIMEOUT_MS = 5000;

// One element reads every length in turn: a media element per row stalls the page past a few hundred.
let prober: HTMLAudioElement | null = null;
const waiting: string[] = [];
const requested = new Set<string>();
let draining = false;

/** Seconds of the recording at `src`; null when it can't be read. */
const readDuration = (src: string) =>
  new Promise<number | null>((resolve) => {
    prober ??= new Audio();
    const audio = prober;
    const listening = new AbortController();
    const settle = (duration: number | null) => {
      listening.abort();
      clearTimeout(timer);
      resolve(duration);
    };
    // A file that never answers still plays; its length shows once it does.
    const timer = setTimeout(() => settle(0), PROBE_TIMEOUT_MS);
    audio.addEventListener(
      "loadedmetadata",
      () => settle(Number.isFinite(audio.duration) ? audio.duration : 0),
      { signal: listening.signal }
    );
    audio.addEventListener("error", () => settle(null), {
      signal: listening.signal,
    });
    audio.preload = "metadata";
    audio.src = src;
  });

const probe = async (fileName: string): Promise<RecordingInfo> => {
  try {
    const src = await recordingSrc(fileName);
    const duration = await readDuration(src);
    return duration === null
      ? { status: "missing" }
      : { duration, src, status: "ready" };
  } catch {
    return { status: "missing" };
  }
};

const drainQueue = async (): Promise<void> => {
  const fileName = waiting.shift();
  if (fileName === undefined) {
    prober?.removeAttribute("src");
    draining = false;
    return;
  }
  const info = await probe(fileName);
  useRecordingInfoStore.setState((state) => ({
    infos: { ...state.infos, [fileName]: info },
  }));
  await drainQueue();
};

/** Queues a recording's length and location, read once, oldest request first. */
export const requestRecordingInfo = (fileName: string) => {
  if (requested.has(fileName)) {
    return;
  }
  requested.add(fileName);
  waiting.push(fileName);
  if (!draining) {
    draining = true;
    drainQueue().catch(() => undefined);
  }
};

/** A dictation's recording: undefined until read (or without a file), then its length or "missing" (deleted or never written). */
export const useRecordingInfo = (fileName: string | null) => {
  useEffect(() => {
    if (fileName !== null) {
      requestRecordingInfo(fileName);
    }
  }, [fileName]);
  return useRecordingInfoStore((state) =>
    fileName === null ? undefined : state.infos[fileName]
  );
};
