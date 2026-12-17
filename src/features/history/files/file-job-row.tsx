import { Button } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import type { DotGlyphName } from "@/components/ui/dot-glyphs";
import { DotIcon } from "@/components/ui/dot-icon";
import { copyText } from "@/features/history/feed/history-actions";
import { clockTime } from "@/features/history/feed/history-time";
import { DotProgress } from "@/features/history/files/dot-progress";
import {
  type JobTone,
  jobPercent,
  jobStatusLine,
} from "@/features/history/files/file-job-copy";
import { cn } from "@/lib/utils";
import {
  type FileTranscriptionItem,
  useFileTranscriptionStore,
} from "@/stores/file-transcription-store";

const TONE_GLYPHS: Record<JobTone, DotGlyphName> = {
  done: "check",
  problem: "warning",
  progress: "waveform",
};

function JobButton({
  glyph,
  label,
  onClick,
}: {
  glyph: DotGlyphName;
  label: string;
  onClick: () => void;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            aria-label={label}
            iconOnly
            onClick={onClick}
            variant="ghost"
          />
        }
      >
        <DotIcon name={glyph} />
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/** One dropped file: what Echo is doing with it, or how it ended. */
export function FileJobRow({ item }: { item: FileTranscriptionItem }) {
  const removeItem = useFileTranscriptionStore((state) => state.removeItem);
  const line = jobStatusLine(item);
  const trailing =
    line.tone === "progress"
      ? jobPercent(item)
      : clockTime(new Date(item.timestamp));
  const transcript = item.status === "complete" ? item.text?.trim() : undefined;
  return (
    <li className="flex gap-3.5 px-6 py-3.5">
      <div className="flex w-[72px] shrink-0">
        <span className="flex h-7 w-[62px] items-center justify-center text-e-fg-2">
          <DotIcon
            className={cn(line.tone === "progress" && "animate-pulse")}
            name={TONE_GLYPHS[line.tone]}
            size={15}
          />
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-[7px]">
        <p className="truncate font-medium text-[14.5px] text-e-fg-1">
          {item.fileName}
        </p>
        {transcript ? (
          <p className="line-clamp-3 text-[14px] text-e-fg-2 leading-[1.45]">
            {transcript}
          </p>
        ) : null}
        <p className="flex flex-wrap items-center gap-x-1.5 text-[12px]">
          <span
            className={cn(
              "font-medium",
              line.tone === "problem" ? "text-e-fg-1" : "text-e-fg-2"
            )}
          >
            {line.text}
          </span>
          {trailing ? (
            <>
              <span aria-hidden="true" className="text-e-fg-4">
                ·
              </span>
              <span className="text-e-fg-3">{trailing}</span>
            </>
          ) : null}
        </p>
        {line.tone === "progress" ? (
          <DotProgress
            className="mt-1"
            label={`Transcribing ${item.fileName}`}
            value={item.progress < 0 ? null : item.progress}
          />
        ) : null}
      </div>
      {line.tone === "progress" ? null : (
        <div className="flex shrink-0 items-start gap-0.5">
          {transcript ? (
            <JobButton
              glyph="copy"
              label="Copy transcript"
              onClick={() => copyText(transcript)}
            />
          ) : null}
          <JobButton
            glyph="close"
            label={`Dismiss ${item.fileName}`}
            onClick={() => removeItem(item.id)}
          />
        </div>
      )}
    </li>
  );
}
