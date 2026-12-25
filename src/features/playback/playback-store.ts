import { useEffect } from "react";
import { toast } from "sonner";
import { create } from "zustand";
import { loadWaveformPeaks } from "@/lib/utils/waveform-peaks";

interface PlaybackState {
  /** Seconds of the loaded recording; 0 until its metadata is in. */
  duration: number;
  /** Recording loaded in the player; it keeps its place while paused. */
  entryId: number | null;
  /** Loudness levels of the loaded recording, null until decoded. */
  peaks: number[] | null;
  playing: boolean;
  /** Seconds into the loaded recording. */
  position: number;
}

interface PlaybackStore extends PlaybackState {
  /** Puts a recording in the player without starting it; keeps the place of one already there. */
  load: (entryId: number, src: string) => void;
  seek: (seconds: number) => void;
  stop: () => void;
  toggle: (entryId: number, src: string) => Promise<void>;
}

const idle = (): PlaybackState => ({
  duration: 0,
  entryId: null,
  peaks: null,
  playing: false,
  position: 0,
});

// One element for the whole list: starting a recording stops the previous one.
let player: HTMLAudioElement | null = null;
let positionFrame = 0;

const setPlayback = (state: Partial<PlaybackState>) =>
  usePlaybackStore.setState(state);

const followPosition = () => {
  if (!player) {
    return;
  }
  setPlayback({ position: player.currentTime });
  if (!player.paused) {
    positionFrame = requestAnimationFrame(followPosition);
  }
};

const createPlayer = () => {
  const audio = new Audio();
  audio.preload = "auto";
  audio.addEventListener("loadedmetadata", () =>
    setPlayback({
      duration: Number.isFinite(audio.duration) ? audio.duration : 0,
    })
  );
  audio.addEventListener("play", () => {
    setPlayback({ playing: true });
    positionFrame = requestAnimationFrame(followPosition);
  });
  audio.addEventListener("pause", () => {
    cancelAnimationFrame(positionFrame);
    setPlayback({ playing: false, position: audio.currentTime });
  });
  audio.addEventListener("ended", () =>
    setPlayback({ position: audio.duration })
  );
  return audio;
};

const startPlaying = async (audio: HTMLAudioElement) => {
  try {
    if (audio.ended) {
      audio.currentTime = 0;
    }
    await audio.play();
  } catch {
    toast.error("Couldn't play this recording");
    setPlayback({ playing: false });
  }
};

const showPeaks = async (entryId: number, src: string) => {
  const peaks = await loadWaveformPeaks(src);
  if (usePlaybackStore.getState().entryId === entryId) {
    setPlayback({ peaks });
  }
};

const playerWith = (entryId: number, src: string) => {
  player ??= createPlayer();
  if (usePlaybackStore.getState().entryId !== entryId) {
    player.pause();
    player.src = src;
    setPlayback({ ...idle(), entryId });
    showPeaks(entryId, src);
  }
  return player;
};

export const usePlaybackStore = create<PlaybackStore>()((set, get) => ({
  ...idle(),
  load: (entryId, src) => {
    playerWith(entryId, src);
  },
  seek: (seconds) => {
    const { duration } = get();
    if (!(player && duration > 0)) {
      return;
    }
    player.currentTime = Math.min(duration, Math.max(0, seconds));
    set({ position: player.currentTime });
  },
  stop: () => {
    player?.pause();
    player?.removeAttribute("src");
    set(idle());
  },
  toggle: async (entryId, src) => {
    const audio = playerWith(entryId, src);
    if (audio.paused) {
      await startPlaying(audio);
    } else {
      audio.pause();
    }
  },
}));

export const useStopPlaybackOnLeave = () =>
  useEffect(() => () => usePlaybackStore.getState().stop(), []);
