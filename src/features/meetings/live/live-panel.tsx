import { Button } from "@ctrl-ui/react/ui/button";
import { useState } from "react";
import { DotIcon } from "@/components/ui/dot-icon";
import { meetingDate } from "@/features/meetings/lib/meeting-format";
import { talkShare } from "@/features/meetings/lib/speakers";
import { LiveTranscript } from "@/features/meetings/live/live-transcript";
import { useRecordingClock } from "@/features/meetings/live/use-recording-clock";
import { BatchProgressLine } from "@/features/meetings/past/entry-status";
import { visibleTranscript } from "@/features/meetings/shared/transcript-order";
import { useMeetingModels } from "@/features/models/use-meeting-models";
import { StatFigure } from "@/features/settings/stat-figure";
import { reportFailure } from "@/lib/async/report-failure";
import { cn } from "@/lib/utils";
import { clockTime, formatClockMs } from "@/lib/utils/time-format";
import { meetingsOf, useMeetingStore } from "@/stores/meeting-store";

const useCurrentMeeting = () =>
  useMeetingStore((s) =>
    meetingsOf(s).find((meeting) => meeting.id === s.currentMeetingId)
  );

const StatusPill = ({ recording }: { recording: boolean }) => (
  <p className="flex h-6.5 items-center gap-[7px] font-medium text-[11.5px]">
    <span
      className={cn(
        "size-[7px] rounded-full",
        recording
          ? "animate-pulse bg-e-rec shadow-[0_0_8px_var(--e-rec-glow)]"
          : "bg-e-lit shadow-[0_0_8px_var(--e-glow-3)]"
      )}
    />
    <span className={cn(recording ? "text-e-rec-text" : "text-e-fg-2")}>
      {recording ? "Recording" : "Transcribing"}
    </span>
  </p>
);

const StopButton = () => {
  const stopMeeting = useMeetingStore((s) => s.stopMeeting);
  const [stopping, setStopping] = useState(false);
  const stop = async () => {
    setStopping(true);
    try {
      await stopMeeting();
    } catch (error) {
      reportFailure("stop the meeting", error);
    } finally {
      setStopping(false);
    }
  };
  return (
    <Button
      disabled={stopping}
      onClick={() => {
        stop().catch(() => undefined);
      }}
      size="md"
      variant="solid"
    >
      <DotIcon name="stop" />
      Stop and transcribe
    </Button>
  );
};

const ModelsNeeded = () => {
  const models = useMeetingModels();
  if (!models.known || models.ready) {
    return null;
  }
  return (
    <div className="flex flex-wrap items-center gap-3 px-6">
      <p className="flex items-center gap-1.5 font-medium text-[12px] text-e-fg-2">
        <DotIcon className="text-e-fg-3" name="warning" size={13} />
        The transcript needs the meeting models. Download them while you talk.
      </p>
      <Button
        disabled={models.downloading}
        onClick={() => {
          models.ensure().catch(() => undefined);
        }}
        size="md"
        variant="surface"
      >
        <DotIcon name="download" />
        {models.downloading ? "Downloading…" : models.label}
      </Button>
    </div>
  );
};

const TalkShare = () => {
  const streamingFinals = useMeetingStore((s) => s.streamingFinals);
  const liveSegments = useMeetingStore((s) => s.liveSegments);
  const batchProgress = useMeetingStore((s) => s.batchProgress);
  const share = talkShare(
    visibleTranscript(streamingFinals, liveSegments, batchProgress)
  );
  if (share === null) {
    return null;
  }
  return (
    <StatFigure
      align="end"
      caption="You talked"
      className="px-6"
      value={`${share}%`}
    />
  );
};

export const LivePanel = () => {
  useRecordingClock();
  const recording = useMeetingStore((s) => s.activity === "recording");
  const elapsedMs = useMeetingStore((s) => s.elapsedMs);
  const meeting = useCurrentMeeting();
  return (
    <section aria-label="Live meeting" className="flex flex-col gap-7">
      <div className="flex flex-wrap items-start justify-between gap-4 px-6">
        <div className="flex min-w-0 flex-col gap-3.5">
          <StatusPill recording={recording} />
          <div className="flex flex-col gap-1">
            <h2 className="font-medium text-[19px] text-e-fg-1">
              {meeting?.title ?? "Meeting"}
            </h2>
            {meeting ? (
              <p className="text-[12.5px] text-e-fg-3">
                Started {clockTime(meetingDate(meeting))}
              </p>
            ) : null}
          </div>
        </div>
        <div className="flex flex-col items-end gap-3.5">
          <p
            aria-label="Elapsed time"
            className="font-bold font-dot text-[34px] text-e-fg-1 tabular-nums leading-none"
            role="timer"
          >
            {formatClockMs(elapsedMs)}
          </p>
          {recording ? <StopButton /> : null}
        </div>
      </div>
      {recording ? <ModelsNeeded /> : null}
      {!recording && meeting ? (
        <div className="px-6">
          <BatchProgressLine meeting={meeting} />
        </div>
      ) : null}
      <LiveTranscript />
      <TalkShare />
    </section>
  );
};
