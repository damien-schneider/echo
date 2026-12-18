import { cn } from "@ctrl-ui/react/lib/cn";
import { speakerStamp } from "@/features/meetings/lib/speakers";
import { type LiveLine, liveLines } from "@/features/meetings/live/live-lines";
import { visibleTranscript } from "@/features/meetings/shared/transcript-order";
import { useMeetingStore } from "@/stores/meeting-store";

const SHOWN_LINES = 6;
// The newest line reads fully; the two before it fade.
const FADE_BY_AGE = ["opacity-100", "opacity-70"] as const;

function LineText({ line, newest }: { line: LiveLine; newest: boolean }) {
  if (!newest) {
    return <p className="type-body text-e-fg-1">{line.text}</p>;
  }
  return (
    <p className="type-body-lg text-e-fg-1">
      {line.text}
      {line.live ? (
        <span
          aria-hidden="true"
          className="ml-0.5 inline-block h-[19px] w-[1.5px] animate-pulse bg-e-lit align-text-bottom shadow-[0_0_6px_var(--e-glow-3)]"
        />
      ) : null}
    </p>
  );
}

// Without Voxtral the dictation model still writes live lines.
function EmptyTranscript() {
  const recording = useMeetingStore((state) => state.activity === "recording");
  return (
    <p className="type-label px-6 text-e-fg-3">
      {recording
        ? "Lines appear here as people talk."
        : "Lines appear here as they are transcribed."}
    </p>
  );
}

export function LiveTranscript() {
  const streamingFinals = useMeetingStore((state) => state.streamingFinals);
  const liveSegments = useMeetingStore((state) => state.liveSegments);
  const batchProgress = useMeetingStore((state) => state.batchProgress);
  const interims = useMeetingStore((state) => state.interimSegments);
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
                "type-micro",
                newest ? "text-e-fg-1" : "text-e-fg-2"
              )}
            >
              {speakerStamp(line.speaker, line.startMs)}
            </span>
            <LineText line={line} newest={newest} />
          </li>
        );
      })}
    </ol>
  );
}
