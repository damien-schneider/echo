import { useEffect } from "react";
import { toast } from "sonner";
import { create } from "zustand";
import { couldnt } from "@/lib/copy";

/** A recording the player can load: `id` names it ("entry:12", "meeting:4"), `src` is its asset URL. */
export interface PlaybackSource {
  id: string;
  src: string;
}

interface PlaybackState {
  /** Seconds of the loaded recording; 0 until its metadata is in. */
  duration: number;
  playing: boolean;
  /** Seconds into the loaded recording. */
  position: number;
  /** Recording loaded in the player; it keeps its place while paused. */
  sourceId: string | null;
}

interface PlaybackStore extends PlaybackState {
  playFrom: (source: PlaybackSource, seconds: number) => Promise<void>;
  /** Moves the playhead of `source`, loading it paused when another recording is in. */
  seek: (source: PlaybackSource, seconds: number) => void;
  stop: () => void;
  toggle: (source: PlaybackSource) => Promise<void>;
}

export const entrySourceId = (entryId: number) => `entry:${entryId}`;
export const meetingSourceId = (meetingId: number) => `meeting:${meetingId}`;

const idle = (): PlaybackState => ({
  duration: 0,
  playing: false,
  position: 0,
  sourceId: null,
});

// One element for the whole app: starting a recording stops whatever played before.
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
  return audio;
};

const startPlaying = async (audio: HTMLAudioElement) => {
  try {
    if (audio.ended) {
      audio.currentTime = 0;
    }
    await audio.play();
  } catch {
    toast.error(couldnt("play this recording"));
    setPlayback({ playing: false });
  }
};

/** The player with `source` in it, loading it (paused, from the start) if another recording was in. */
const playerFor = (source: PlaybackSource) => {
  player ??= createPlayer();
  if (usePlaybackStore.getState().sourceId !== source.id) {
    player.pause();
    player.src = source.src;
    setPlayback({ ...idle(), sourceId: source.id });
  }
  return player;
};

const clampedTime = (seconds: number) => {
  const { duration } = usePlaybackStore.getState();
  const start = Math.max(0, seconds);
  return duration > 0 ? Math.min(duration, start) : start;
};

export const usePlaybackStore = create<PlaybackStore>()((set, get) => ({
  ...idle(),
  playFrom: async (source, seconds) => {
    get().seek(source, seconds);
    await startPlaying(playerFor(source));
  },
  seek: (source, seconds) => {
    const audio = playerFor(source);
    audio.currentTime = clampedTime(seconds);
    set({ position: audio.currentTime });
  },
  stop: () => {
    player?.pause();
    player?.removeAttribute("src");
    set(idle());
  },
  toggle: async (source) => {
    const audio = playerFor(source);
    if (audio.paused) {
      await startPlaying(audio);
    } else {
      audio.pause();
    }
  },
}));

/** Playback of one recording: idle values unless it is the one loaded, so other recordings' ticks don't re-render it. */
export const useSourcePlayback = (sourceId: string) => {
  const loaded = usePlaybackStore((state) => state.sourceId === sourceId);
  const playing = usePlaybackStore(
    (state) => state.sourceId === sourceId && state.playing
  );
  const position = usePlaybackStore((state) =>
    state.sourceId === sourceId ? state.position : 0
  );
  const duration = usePlaybackStore((state) =>
    state.sourceId === sourceId ? state.duration : 0
  );
  return { duration, loaded, playing, position };
};

/** Silences the player when the surface showing its controls goes away. */
export const useStopPlaybackOnUnmount = () => {
  useEffect(() => () => usePlaybackStore.getState().stop(), []);
};
