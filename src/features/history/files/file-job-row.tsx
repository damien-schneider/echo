import { cn } from "@ctrl-ui/react/lib/cn";
import type { DotGlyphName } from "@echo/ui/dot-glyphs";
import { DotProgress } from "@/components/ui/dot-progress";
import { CopyAction } from "@/features/controls/copy-action";
import { IconAction } from "@/features/controls/icon-action";
import { LeadGlyph, ListRow } from "@/features/entry-list/list-row";
import { MetaLine } from "@/features/entry-list/meta-line";
import {
  type JobTone,
  jobPercent,
  jobStatusLine,
} from "@/features/history/files/file-job-copy";
import { clockTime } from "@/lib/utils/time-format";
import {
  type FileTranscriptionItem,
  useFileTranscriptionStore,
} from "@/stores/file-transcription-store";

const TONE_GLYPHS: Record<JobTone, DotGlyphName> = {
  done: "check",
  problem: "warning",
  progress: "waveform",
};

interface FinishedJobProps {
  item: FileTranscriptionItem;
  transcript: string | undefined;
}

const FinishedJobActions = ({ item, transcript }: FinishedJobProps) => {
  const removeItem = useFileTranscriptionStore((state) => state.removeItem);
  return (
    <div className="flex shrink-0 items-start gap-0.5">
      {transcript ? (
        <CopyAction subject="transcript" text={transcript} />
      ) : null}
      <IconAction
        glyph="close"
        label={`Dismiss ${item.fileName}`}
        onClick={() => removeItem(item.id)}
      />
    </div>
  );
};

export function FileJobRow({ item }: { item: FileTranscriptionItem }) {
  const line = jobStatusLine(item);
  const running = line.tone === "progress";
  const transcript = item.status === "complete" ? item.text?.trim() : undefined;
  return (
    <ListRow
      lead={
        <LeadGlyph
          className={cn(running && "animate-pulse")}
          glyph={TONE_GLYPHS[line.tone]}
        />
      }
      trailing={
        running ? null : (
          <FinishedJobActions item={item} transcript={transcript} />
        )
      }
    >
      <p className="type-body truncate font-medium text-e-fg-1">
        {item.fileName}
      </p>
      {transcript ? (
        <p className="type-body-sm line-clamp-3 text-e-fg-2">{transcript}</p>
      ) : null}
      <MetaLine
        lead={
          <span className={cn(line.tone === "problem" && "text-e-fg-1")}>
            {line.text}
          </span>
        }
        parts={[
          running ? jobPercent(item) : clockTime(new Date(item.timestamp)),
        ]}
      />
      {running ? (
        <DotProgress
          className="mt-1"
          label={`Transcribing ${item.fileName}`}
          value={item.progress < 0 ? null : item.progress * 100}
        />
      ) : null}
    </ListRow>
  );
}
