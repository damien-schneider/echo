import { Button } from "@ctrl-ui/react/ui/button";
import { invoke } from "@tauri-apps/api/core";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { DotIcon } from "@/components/ui/dot-icon";
import { formatClock } from "@/features/dictate/last-dictation/recording-peaks";
import { RecordingWaveform } from "@/features/dictate/last-dictation/recording-waveform";
import {
  type LastDictation,
  useLastDictation,
  useRecordingPeaks,
} from "@/features/dictate/last-dictation/use-last-dictation";
import { errorMessage } from "@/lib/utils";

const startRecording = async () => {
  try {
    await invoke("start_transcription_from_overlay");
  } catch (error) {
    toast.error(errorMessage(error, "Couldn't start recording"));
  }
};

const RecordNewButton = () => (
  <Button onClick={startRecording} size="md" variant="surface">
    <DotIcon name="microphone" />
    Record new
  </Button>
);

interface PlaybackProps {
  src: string;
}

const LastDictationPlayback = ({ src }: PlaybackProps) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [time, setTime] = useState(0);
  const levels = useRecordingPeaks(src);
  const toggle = () => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }
    if (audio.paused) {
      audio.play().catch(() => toast.error("Couldn't play the recording"));
    } else {
      audio.pause();
    }
  };
  return (
    <>
      <audio
        onEnded={() => setTime(0)}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
        onPause={() => setPlaying(false)}
        onPlay={() => setPlaying(true)}
        onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
        preload="metadata"
        ref={audioRef}
        src={src}
      >
        <track kind="captions" />
      </audio>
      <Button
        aria-label={
          playing ? "Pause your last dictation" : "Play your last dictation"
        }
        iconOnly
        onClick={toggle}
        size="md"
        variant="surface"
      >
        <DotIcon name={playing ? "pause" : "play"} />
      </Button>
      <RecordingWaveform
        className="flex-1"
        levels={levels}
        progress={playing || time > 0 ? time / (duration || 1) : 1}
      />
      <span className="type-mono text-[11.5px] text-e-fg-3">
        {formatClock(playing ? time : duration)}
      </span>
      <span className="font-medium text-[12.5px] text-e-fg-1">
        Your last dictation
      </span>
    </>
  );
};

const stripContent = (lastDictation: LastDictation) => {
  switch (lastDictation.status) {
    case "ready":
      return (
        <LastDictationPlayback key={lastDictation.id} src={lastDictation.src} />
      );
    case "none":
      return (
        <span className="flex-1 text-[12.5px] text-e-fg-3">
          Your dictations play back here.
        </span>
      );
    default:
      return <span className="flex-1" />;
  }
};

/** Top of every Dictate page: replay the last dictation or start a new one. */
export function LastDictationStrip() {
  const lastDictation = useLastDictation();
  return (
    <div className="flex min-h-9 items-center gap-3.5 px-6">
      {stripContent(lastDictation)}
      <RecordNewButton />
    </div>
  );
}
