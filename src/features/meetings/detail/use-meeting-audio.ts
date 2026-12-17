import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import { type SyntheticEvent, useEffect, useRef, useState } from "react";
import { usePlaybackRequestStore } from "@/features/meetings/shared/open-meeting";

export type MeetingAudioLoad = "loading" | "ready" | "missing";

const useAudioSource = (meetingId: number) => {
  const [src, setSrc] = useState<string | null>(null);
  const [load, setLoad] = useState<MeetingAudioLoad>("loading");
  useEffect(() => {
    let cancelled = false;
    setLoad("loading");
    invoke<string | null>("get_meeting_audio_path", { meetingId })
      .then((path) => {
        if (cancelled) {
          return;
        }
        setSrc(path ? convertFileSrc(path, "asset") : null);
        setLoad(path ? "ready" : "missing");
      })
      .catch(() => {
        if (!cancelled) {
          setLoad("missing");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [meetingId]);
  return { load, src };
};

/** The meeting's mixed recording: whether it plays, where it is, and seeking. */
export const useMeetingAudio = (meetingId: number, lengthMs: number) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const { load, src } = useAudioSource(meetingId);
  const [playing, setPlaying] = useState(false);
  const [positionMs, setPositionMs] = useState(0);
  const [durationMs, setDurationMs] = useState<number | null>(null);

  const play = () => {
    audioRef.current?.play().catch(() => setPlaying(false));
  };

  const seek = (ms: number, startPlaying = false) => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }
    audio.currentTime = ms / 1000;
    setPositionMs(ms);
    if (startPlaying) {
      play();
    }
  };

  const onLoadedMetadata = (event: SyntheticEvent<HTMLAudioElement>) => {
    const seconds = event.currentTarget.duration;
    if (Number.isFinite(seconds)) {
      setDurationMs(seconds * 1000);
    }
    const request = usePlaybackRequestStore.getState();
    if (request.meetingId === meetingId) {
      request.settle();
      play();
    }
  };

  return {
    audioProps: {
      onEnded: () => setPlaying(false),
      onLoadedMetadata,
      onPause: () => setPlaying(false),
      onPlay: () => setPlaying(true),
      onTimeUpdate: (event: SyntheticEvent<HTMLAudioElement>) =>
        setPositionMs(event.currentTarget.currentTime * 1000),
      preload: "metadata",
      ref: audioRef,
      src: src ?? undefined,
    },
    durationMs: durationMs ?? lengthMs,
    load,
    playing,
    positionMs,
    seek,
    toggle: () => {
      if (playing) {
        audioRef.current?.pause();
      } else {
        play();
      }
    },
  };
};

export type MeetingAudio = ReturnType<typeof useMeetingAudio>;
