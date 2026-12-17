import { toast } from "sonner";
import { create } from "zustand";
import { loadWaveformPeaks } from "@/features/history/playback/waveform-peaks";

interface PlaybackState {
  /** Seconds of the loaded recording; 0 until its metadata is in. */
  duration: number;
  /** Recording loaded in the player; it keeps its place while paused. */
  entryId: number | null;
  /** Bar heights of the loaded recording, null until decoded. */
  peaks: number[] | null;
  playing: boolean;
  /** Seconds into the loaded recording. */
  position: number;
}

interface PlaybackStore extends PlaybackState {
  /** Moves the playhead to a fraction (0–1) of the loaded recording. */
  seek: (fraction: number) => void;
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

const loadRecording = async (entryId: number, src: string) => {
  player ??= createPlayer();
  player.pause();
  player.src = src;
  setPlayback({ ...idle(), entryId });
  const peaks = loadWaveformPeaks(src);
  await startPlaying(player);
  const decoded = await peaks;
  if (usePlaybackStore.getState().entryId === entryId) {
    setPlayback({ peaks: decoded });
  }
};

export const usePlaybackStore = create<PlaybackStore>()((set, get) => ({
  ...idle(),
  seek: (fraction) => {
    const { duration } = get();
    if (!(player && duration > 0)) {
      return;
    }
    player.currentTime = Math.min(1, Math.max(0, fraction)) * duration;
    set({ position: player.currentTime });
  },
  stop: () => {
    player?.pause();
    player?.removeAttribute("src");
    set(idle());
  },
  toggle: async (entryId, src) => {
    if (!(player && get().entryId === entryId)) {
      await loadRecording(entryId, src);
      return;
    }
    if (player.paused) {
      await startPlaying(player);
    } else {
      player.pause();
    }
  },
}));
