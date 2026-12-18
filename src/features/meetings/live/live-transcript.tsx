import { cn } from "@ctrl-ui/react/lib/cn";
import { usePresence } from "@/features/controls/presence";
import { PresenceItem } from "@/features/controls/presence-item";
import { speakerStamp } from "@/features/meetings/lib/speakers";
import { type LiveLine, liveLines } from "@/features/meetings/live/live-lines";
import { visibleTranscript } from "@/features/meetings/shared/transcript-order";
import { useMeetingStore } from "@/stores/meeting-store";

const SHOWN_LINES = 6;
// The newest line reads fully; the two before it fade.
const FADE_BY_AGE = ["opacity-100", "opacity-70"] as const;
const LINE_MOTION = "duration-(--e-dur-3) ease-(--e-ease-out)";

function LineText({ line, newest }: { line: LiveLine; newest: boolean }) {
  return (
    <p
      className={cn(
        "text-e-fg-1 transition-[font-size]",
        LINE_MOTION,
        newest ? "type-body-lg" : "type-body"
      )}
    >
      {line.text}
      {newest && line.live ? (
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
    <p className="type-label px-6 pt-3.5 text-e-fg-3">
      {recording
        ? "Lines appear here as people talk."
        : "Lines appear here as they are transcribed."}
    </p>
  );
}

const EMPTY_KEY = "empty";

const useShownLines = () => {
  const streamingFinals = useMeetingStore((state) => state.streamingFinals);
  const liveSegments = useMeetingStore((state) => state.liveSegments);
  const batchProgress = useMeetingStore((state) => state.batchProgress);
  const interims = useMeetingStore((state) => state.interimSegments);
  return liveLines({
    interims: [interims.mic, interims.system],
    segments: visibleTranscript(streamingFinals, liveSegments, batchProgress),
  }).slice(-SHOWN_LINES);
};

/** New lines open in at the bottom, the oldest closes out at the top, and each one dims as it ages. */
export function LiveTranscript() {
  const lines = useShownLines();
  // The empty note is a row too, so the first line takes its place instead of popping in under it.
  const rows = usePresence<LiveLine | null>(
    lines.length > 0 ? lines : [null],
    (line) => line?.key ?? EMPTY_KEY
  );
  const newestKey = lines.at(-1)?.key;
  const ageOf = (key: string) =>
    lines.length - 1 - lines.findIndex((line) => line.key === key);
  // Space sits above each line, so a closing line's clip bleeds into blank space, not the next stamp.
  return (
    <ol
      aria-label="Live transcript"
      aria-live="polite"
      className="-mt-3.5 flex flex-col"
    >
      {rows.map(({ item, key, phase }) => {
        const newest = key === newestKey;
        if (item === null) {
          return (
            <PresenceItem as="li" key={key} phase={phase}>
              <EmptyTranscript />
            </PresenceItem>
          );
        }
        return (
          <PresenceItem as="li" key={key} phase={phase}>
            <div
              className={cn(
                "flex flex-col gap-1.5 px-6 pt-3.5 transition-opacity",
                LINE_MOTION,
                FADE_BY_AGE[ageOf(key)] ?? "opacity-40"
              )}
            >
              <span
                className={cn(
                  "type-micro transition-colors",
                  LINE_MOTION,
                  newest ? "text-e-fg-1" : "text-e-fg-2"
                )}
              >
                {speakerStamp(item.speaker, item.startMs)}
              </span>
              <LineText line={item} newest={newest} />
            </div>
          </PresenceItem>
        );
      })}
    </ol>
  );
}
