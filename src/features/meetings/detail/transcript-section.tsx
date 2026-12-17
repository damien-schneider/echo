import { Button } from "@ctrl-ui/react/ui/button";
import { toast } from "sonner";
import { DotIcon } from "@/components/ui/dot-icon";
import { formatClock } from "@/features/meetings/lib/meeting-format";
import { speakerNamer } from "@/features/meetings/lib/speakers";
import { SettingsSection } from "@/features/settings/settings-section";
import type { MeetingSegment } from "@/lib/types";
import { cn } from "@/lib/utils";

const lineKey = (speaker: string, startMs: number) =>
  `${speaker} · ${formatClock(startMs)}`;

interface TranscriptLineProps {
  active: boolean;
  label: string;
  onPlay: () => void;
  text: string;
}

const TranscriptLine = ({
  active,
  label,
  onPlay,
  text,
}: TranscriptLineProps) => (
  <li>
    <button
      aria-current={active ? "true" : undefined}
      className="group flex w-full flex-col gap-[5px] rounded-2xl px-1 py-[9px] text-left outline-none focus-visible:bg-e-fill-1"
      onClick={onPlay}
      type="button"
    >
      <span className="flex items-center gap-2">
        {active ? (
          <span className="size-[5px] rounded-full bg-e-lit shadow-[0_0_6px_var(--e-glow-2)]" />
        ) : null}
        <span
          className={cn(
            "font-mono text-[10.5px] uppercase tracking-[0.5px]",
            active ? "text-e-fg-1" : "text-e-fg-3"
          )}
        >
          {label}
        </span>
      </span>
      <span
        className={cn(
          "leading-[1.45] transition-colors group-hover:text-e-fg-1",
          active ? "text-[15px] text-e-fg-1" : "text-[14px] text-e-fg-2"
        )}
      >
        {text}
      </span>
    </button>
  </li>
);

interface TranscriptSectionProps {
  emptyNote: string;
  onPlayFrom: (ms: number) => void;
  positionMs: number;
  segments: readonly MeetingSegment[];
}

export const TranscriptSection = ({
  emptyNote,
  onPlayFrom,
  positionMs,
  segments,
}: TranscriptSectionProps) => {
  const name = speakerNamer(segments);
  const active =
    positionMs > 0
      ? segments.findLastIndex((segment) => segment.start_ms <= positionMs)
      : -1;
  const copyTranscript = () => {
    const text = segments
      .map(
        (segment) =>
          `${lineKey(name(segment), segment.start_ms)}\n${segment.text}`
      )
      .join("\n\n");
    navigator.clipboard
      .writeText(text)
      .then(() => toast.success("Transcript copied"))
      .catch(() => toast.error("Couldn't copy the transcript"));
  };
  const hasLines = segments.length > 0;
  return (
    <div className="flex flex-col gap-3">
      <SettingsSection
        action={
          hasLines ? (
            <Button
              aria-label="Copy transcript"
              iconOnly
              onClick={copyTranscript}
              size="md"
              variant="ghost"
            >
              <DotIcon name="copy" />
            </Button>
          ) : null
        }
        description={hasLines ? "Click a line to play from there." : emptyNote}
        title="Transcript"
      />
      {hasLines ? (
        <ol className="flex flex-col px-5 py-1">
          {segments.map((segment, index) => (
            <TranscriptLine
              active={index === active}
              key={segment.id || `${segment.audio_source}-${segment.start_ms}`}
              label={lineKey(name(segment), segment.start_ms)}
              onPlay={() => onPlayFrom(segment.start_ms)}
              text={segment.text}
            />
          ))}
        </ol>
      ) : null}
    </div>
  );
};
