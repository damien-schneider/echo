import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import { invoke } from "@tauri-apps/api/core";
import type { ReactNode } from "react";
import { playbackNote } from "@/features/dictate/last-dictation/playback-note";
import {
  type LastRecording,
  retryLastDictation,
  useLastRecording,
} from "@/features/dictate/last-dictation/use-last-dictation";
import { DotPlayButton } from "@/features/playback/dots/dot-play-button";
import { DotWaveform } from "@/features/playback/dots/dot-waveform";
import {
  entrySourceId,
  usePlaybackStore,
  useSourcePlayback,
  useStopPlaybackOnUnmount,
} from "@/features/playback/playback-store";
import { useWaveformPeaks } from "@/features/playback/waveform/use-waveform-peaks";
import { WaveScrubber } from "@/features/playback/waveform/wave-scrubber";
import { SettingsSection } from "@/features/settings/settings-section";
import { tellOnFailure } from "@/lib/async/report-failure";
import { couldntLoad, TRY_AGAIN } from "@/lib/copy";

const startRecording = () =>
  tellOnFailure(
    () => invoke("start_transcription_from_overlay"),
    "start recording"
  );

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
  error: couldntLoad("your last dictation"),
  missing: "Its recording is no longer kept. The text is in History.",
  none: "Your dictations play back here.",
  pending: "Loading…",
} as const;

/** Same shape as the player, so nothing moves when a recording arrives. */
const EmptyStrip = ({
  children,
  reason,
}: {
  children?: ReactNode;
  reason: keyof typeof NOTHING_TO_PLAY;
}) => (
  <StripFrame note={NOTHING_TO_PLAY[reason]}>
    <DotPlayButton disabled label="Play your last dictation" />
    <div className="min-w-0 flex-1">
      <DotWaveform levels={null} progress={0} />
    </div>
    {children}
  </StripFrame>
);

const FailedStrip = ({ detail }: { detail?: string }) => (
  <div role="alert">
    <EmptyStrip reason="error">
      <Button onClick={retryLastDictation} size="md" variant="surface">
        <DotIcon name="redo" />
        {TRY_AGAIN}
      </Button>
    </EmptyStrip>
    {detail ? (
      <p className="type-key break-words px-6 text-e-fg-3">{detail}</p>
    ) : null}
  </div>
);

type Playable = Extract<LastRecording, { status: "ready" }>;

const PlayerStrip = ({ duration, entryId, src }: Playable) => {
  const source = { id: entrySourceId(entryId), src };
  const playback = useSourcePlayback(source.id);
  const toggle = usePlaybackStore((state) => state.toggle);
  const seek = usePlaybackStore((state) => state.seek);
  const levels = useWaveformPeaks(src);
  useStopPlaybackOnUnmount();
  const { playing, position } = playback;
  const length = playback.duration || duration;
  return (
    <StripFrame note={playbackNote({ duration: length, position })}>
      <DotPlayButton
        label={
          playing ? "Pause your last dictation" : "Play your last dictation"
        }
        onClick={() => toggle(source)}
        playing={playing}
      />
      <WaveScrubber
        duration={length}
        levels={levels}
        onSeek={(seconds) => seek(source, seconds)}
        playing={playing}
        position={position}
      />
    </StripFrame>
  );
};

export function LastDictationStrip() {
  const recording = useLastRecording();
  switch (recording.status) {
    case "ready":
      // Keyed: a newer dictation takes the strip, and the replaced one stops playing.
      return <PlayerStrip key={recording.entryId} {...recording} />;
    case "error":
      return <FailedStrip detail={recording.detail} />;
    default:
      return <EmptyStrip reason={recording.status} />;
  }
}
