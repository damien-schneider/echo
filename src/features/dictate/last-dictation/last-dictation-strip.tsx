import { Button } from "@ctrl-ui/react/ui/button";
import { invoke } from "@tauri-apps/api/core";
import { type ReactNode, useEffect } from "react";
import { toast } from "sonner";
import { DotIcon } from "@/components/ui/dot-icon";
import { useLastDictation } from "@/features/dictate/last-dictation/use-last-dictation";
import { DotPlayButton } from "@/features/playback/dot-play-button";
import { DotWaveform } from "@/features/playback/dot-waveform";
import { usePlaybackStore } from "@/features/playback/playback-store";
import { useRecording } from "@/features/playback/use-recording";
import { WaveformScrubber } from "@/features/playback/waveform-scrubber";
import { SettingsSection } from "@/features/settings/settings-section";
import { errorMessage } from "@/lib/utils";
import { formatClock } from "@/lib/utils/time-format";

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

const StripFrame = ({
  children,
  note,
}: {
  children: ReactNode;
  note: string;
}) => (
  <div className="flex flex-col gap-3 pb-5">
    <SettingsSection
      action={<RecordNewButton />}
      description={note}
      title="Your last dictation"
    />
    <div className="flex items-center gap-3 px-6">{children}</div>
  </div>
);

const NOTHING_TO_PLAY = {
  error: "Couldn’t load your last dictation.",
  loading: "Loading…",
  missing: "Its recording is no longer kept. The text is in History.",
  none: "Your dictations play back here.",
} as const;

interface EmptyStripProps {
  children?: ReactNode;
  reason: keyof typeof NOTHING_TO_PLAY;
}

/** Same shape as the player, so nothing moves when a recording arrives. */
const EmptyStrip = ({ children, reason }: EmptyStripProps) => (
  <StripFrame note={NOTHING_TO_PLAY[reason]}>
    <DotPlayButton disabled label="Play your last dictation" />
    <div className="min-w-0 flex-1">
      <DotWaveform levels={null} progress={0} />
    </div>
    {children}
  </StripFrame>
);

interface PlayerStripProps {
  duration: number;
  entryId: number;
  src: string;
}

const PlayerStrip = ({ duration, entryId, src }: PlayerStripProps) => {
  const load = usePlaybackStore((state) => state.load);
  const toggle = usePlaybackStore((state) => state.toggle);
  const playing = usePlaybackStore((state) => state.playing);
  const playedClock = usePlaybackStore((state) =>
    state.position > 0 ? formatClock(state.position) : null
  );
  useEffect(() => {
    load(entryId, src);
  }, [load, entryId, src]);
  const length = formatClock(duration);
  return (
    <StripFrame note={playedClock ? `${playedClock} of ${length}` : length}>
      <DotPlayButton
        label={
          playing ? "Pause your last dictation" : "Play your last dictation"
        }
        onClick={() => toggle(entryId, src)}
        playing={playing}
      />
      <WaveformScrubber />
    </StripFrame>
  );
};

const DictationStrip = ({
  entryId,
  fileName,
}: {
  entryId: number;
  fileName: string;
}) => {
  const recording = useRecording(fileName);
  if (recording.status !== "ready") {
    return <EmptyStrip reason={recording.status} />;
  }
  return (
    <PlayerStrip
      duration={recording.duration}
      entryId={entryId}
      src={recording.src}
    />
  );
};

/** Replay the last dictation or start a new one. */
export function LastDictationStrip() {
  const { lastDictation, retry } = useLastDictation();
  if (lastDictation.status === "error") {
    return (
      <EmptyStrip reason="error">
        <Button onClick={retry} size="md" variant="surface">
          <DotIcon name="redo" />
          Try again
        </Button>
      </EmptyStrip>
    );
  }
  if (lastDictation.status !== "ready") {
    return <EmptyStrip reason={lastDictation.status} />;
  }
  return (
    <DictationStrip
      entryId={lastDictation.id}
      fileName={lastDictation.fileName}
      key={lastDictation.id}
    />
  );
}
