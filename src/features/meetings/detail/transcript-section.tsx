import { cn } from "@ctrl-ui/react/lib/cn";
import { CopyAction } from "@/features/controls/copy-action";
import { speakerNamer, speakerStamp } from "@/features/meetings/lib/speakers";
import { SpeakerLine } from "@/features/meetings/transcript/speaker-line";
import { SettingsSection } from "@/features/settings/settings-section";
import type { MeetingSegment } from "@/lib/types";

const LINE_CLASS =
  "flex w-full flex-col gap-[5px] rounded-(--radius-panel) px-3 py-[9px] text-left";

interface TranscriptLineProps {
  active: boolean;
  onPlay: (() => void) | null;
  speaker: string;
  startMs: number;
  text: string;
}

function TranscriptLine({
  active,
  onPlay,
  speaker,
  startMs,
  text,
}: TranscriptLineProps) {
  const words = (
    <>
      <SpeakerLine isCurrent={active} speaker={speaker} startMs={startMs} />
      <span
        className={cn(
          "type-body-sm leading-[1.45] transition-colors",
          onPlay && "group-hover:text-e-fg-1",
          active ? "text-e-fg-1" : "text-e-fg-2"
        )}
      >
        {text}
      </span>
    </>
  );
  if (onPlay === null) {
    return <li className={LINE_CLASS}>{words}</li>;
  }
  return (
    <li>
      <button
        aria-current={active ? "true" : undefined}
        className={cn("group hover-fill pressable", LINE_CLASS)}
        onClick={onPlay}
        type="button"
      >
        {words}
      </button>
    </li>
  );
}

interface TranscriptSectionProps {
  emptyNote: string;
  /** `null` while there is no recording to play. */
  onPlayFrom: ((ms: number) => void) | null;
  positionMs: number;
  segments: readonly MeetingSegment[];
}

export function TranscriptSection({
  emptyNote,
  onPlayFrom,
  positionMs,
  segments,
}: TranscriptSectionProps) {
  const name = speakerNamer(segments);
  const active =
    positionMs > 0
      ? segments.findLastIndex((segment) => segment.start_ms <= positionMs)
      : -1;
  const transcriptText = () =>
    segments
      .map(
        (segment) =>
          `${speakerStamp(name(segment), segment.start_ms)}\n${segment.text}`
      )
      .join("\n\n");
  const hasLines = segments.length > 0;
  const playNote = onPlayFrom ? "Click a line to play from there." : undefined;
  return (
    <div className="flex flex-col gap-3">
      <SettingsSection
        action={
          hasLines ? (
            <CopyAction subject="transcript" text={transcriptText} />
          ) : null
        }
        description={hasLines ? playNote : emptyNote}
        headingLevel="h3"
        title="Transcript"
      />
      {hasLines ? (
        <ol className="flex flex-col px-3 py-1">
          {segments.map((segment, index) => (
            <TranscriptLine
              active={index === active}
              key={segment.id || `${segment.audio_source}-${segment.start_ms}`}
              onPlay={onPlayFrom && (() => onPlayFrom(segment.start_ms))}
              speaker={name(segment)}
              startMs={segment.start_ms}
              text={segment.text}
            />
          ))}
        </ol>
      ) : null}
    </div>
  );
}
