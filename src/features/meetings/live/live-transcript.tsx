import { visibleTranscript } from "@/features/meeting/transcript-order";
import { type LiveLine, liveLines } from "@/features/meetings/lib/live-lines";
import { formatClock } from "@/features/meetings/lib/meeting-format";
import { useMeetingModel } from "@/features/model-download/use-meeting-model";
import { cn } from "@/lib/utils";
import { useMeetingStore } from "@/stores/meeting-store";

const SHOWN_LINES = 6;
// The newest line reads fully; the two before it fade, as in the design.
const FADE_BY_AGE = ["opacity-100", "opacity-70"] as const;

const LineText = ({ line, newest }: { line: LiveLine; newest: boolean }) => {
  if (!newest) {
    return (
      <p className="text-[14.5px] text-e-fg-1 leading-[1.5]">{line.text}</p>
    );
  }
  return (
    <p className="text-[16.5px] text-e-fg-1 leading-[1.5]">
      {line.text}
      {line.live ? (
        <span
          aria-hidden="true"
          className="ml-0.5 inline-block h-[19px] w-[1.5px] animate-pulse bg-e-lit align-text-bottom shadow-[0_0_6px_var(--e-glow-3)]"
        />
      ) : null}
    </p>
  );
};

const emptyNote = (recording: boolean, streams: boolean) => {
  if (!recording) {
    return "Lines appear here as they are transcribed.";
  }
  return streams
    ? "Lines appear here as people talk."
    : "Live lines need Voxtral Realtime. The full transcript comes when you stop.";
};

const EmptyTranscript = () => {
  const voxtral = useMeetingModel();
  const recording = useMeetingStore((s) => s.activity === "recording");
  return (
    <p className="px-6 text-[13px] text-e-fg-3">
      {emptyNote(recording, voxtral.status?.downloaded ?? true)}
    </p>
  );
};

export const LiveTranscript = () => {
  const streamingFinals = useMeetingStore((s) => s.streamingFinals);
  const liveSegments = useMeetingStore((s) => s.liveSegments);
  const batchProgress = useMeetingStore((s) => s.batchProgress);
  const interims = useMeetingStore((s) => s.interimSegments);
  const lines = liveLines({
    interims: [interims.mic, interims.system],
    segments: visibleTranscript(streamingFinals, liveSegments, batchProgress),
  }).slice(-SHOWN_LINES);
  if (lines.length === 0) {
    return <EmptyTranscript />;
  }
  return (
    <ol
      aria-label="Live transcript"
      aria-live="polite"
      className="flex flex-col gap-3.5"
    >
      {lines.map((line, index) => {
        const age = lines.length - 1 - index;
        const newest = age === 0;
        return (
          <li
            className={cn(
              "flex flex-col gap-1.5 px-6",
              FADE_BY_AGE[age] ?? "opacity-40"
            )}
            key={line.key}
          >
            <span
              className={cn(
                "font-mono text-[10.5px] uppercase tracking-[1px]",
                newest ? "text-e-fg-1" : "text-e-fg-2"
              )}
            >
              {line.speaker} · {formatClock(line.startMs)}
            </span>
            <LineText line={line} newest={newest} />
          </li>
        );
      })}
    </ol>
  );
};
