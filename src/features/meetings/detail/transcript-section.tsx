import { cn } from "@ctrl-ui/react/lib/cn";
import { CopyAction } from "@/features/controls/copy-action";
import { speakerNamer, speakerStamp } from "@/features/meetings/lib/speakers";
import { SpeakerLine } from "@/features/meetings/transcript/speaker-line";
import { SettingsSection } from "@/features/settings/settings-section";
import type { MeetingSegment } from "@/lib/types";

interface TranscriptLineProps {
  active: boolean;
  onPlay: () => void;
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
  return (
    <li>
      <button
        aria-current={active ? "true" : undefined}
        className="group hover-fill pressable flex w-full flex-col gap-[5px] rounded-(--radius-panel) px-3 py-[9px] text-left"
        onClick={onPlay}
        type="button"
      >
        <SpeakerLine isCurrent={active} speaker={speaker} startMs={startMs} />
        <span
          className={cn(
            "type-body-sm leading-[1.45] transition-colors group-hover:text-e-fg-1",
            active ? "text-e-fg-1" : "text-e-fg-2"
          )}
        >
          {text}
        </span>
      </button>
    </li>
  );
}

interface TranscriptSectionProps {
  emptyNote: string;
  onPlayFrom: (ms: number) => void;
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
  return (
    <div className="flex flex-col gap-3">
      <SettingsSection
        action={
          hasLines ? (
            <CopyAction subject="transcript" text={transcriptText} />
          ) : null
        }
        description={hasLines ? "Click a line to play from there." : emptyNote}
        headingLevel="h3"
        title="Transcript"
      />
      {hasLines ? (
        <ol className="flex flex-col px-3 py-1">
          {segments.map((segment, index) => (
            <TranscriptLine
              active={index === active}
              key={segment.id || `${segment.audio_source}-${segment.start_ms}`}
              onPlay={() => onPlayFrom(segment.start_ms)}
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
