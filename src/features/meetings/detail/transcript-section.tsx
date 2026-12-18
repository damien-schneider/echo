import { cn } from "@ctrl-ui/react/lib/cn";
import { CopyAction } from "@/features/controls/copy-action";
import { RowButton } from "@/features/controls/row-button";
import { speakerNamer, speakerStamp } from "@/features/meetings/lib/speakers";
import { InfoList } from "@/features/settings/setting-row";
import { SettingsSection } from "@/features/settings/settings-section";
import type { MeetingSegment } from "@/lib/types";

interface TranscriptLineProps {
  active: boolean;
  label: string;
  onPlay: () => void;
  text: string;
}

function TranscriptLine({ active, label, onPlay, text }: TranscriptLineProps) {
  return (
    <li>
      <RowButton
        aria-current={active ? "true" : undefined}
        className="group flex w-full flex-col gap-[5px] rounded-2xl px-1 py-[9px]"
        onClick={onPlay}
      >
        <span className="flex items-center gap-2">
          {active ? (
            <span className="size-[5px] rounded-full bg-e-lit shadow-[0_0_6px_var(--e-glow-2)]" />
          ) : null}
          <span
            className={cn(
              "type-key uppercase",
              active ? "text-e-fg-1" : "text-e-fg-3"
            )}
          >
            {label}
          </span>
        </span>
        <span
          className={cn(
            "type-body-sm leading-[1.45] transition-colors group-hover:text-e-fg-1",
            active ? "text-e-fg-1" : "text-e-fg-2"
          )}
        >
          {text}
        </span>
      </RowButton>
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
        <InfoList ordered>
          {segments.map((segment, index) => (
            <TranscriptLine
              active={index === active}
              key={segment.id || `${segment.audio_source}-${segment.start_ms}`}
              label={speakerStamp(name(segment), segment.start_ms)}
              onPlay={() => onPlayFrom(segment.start_ms)}
              text={segment.text}
            />
          ))}
        </InfoList>
      ) : null}
    </div>
  );
}
