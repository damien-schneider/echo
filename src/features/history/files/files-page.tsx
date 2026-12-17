import { Button } from "@ctrl-ui/react/ui/button";
import { TooltipProvider } from "@ctrl-ui/react/ui/tooltip";
import type { ReactNode } from "react";
import { DotIcon } from "@/components/ui/dot-icon";
import { groupByDay } from "@/features/history/feed/history-time";
import { DropZone } from "@/features/history/files/drop-zone";
import { FileJobRow } from "@/features/history/files/file-job-row";
import {
  type FileTranscriptionItem,
  isFinishedJob,
  useFileTranscriptionStore,
} from "@/stores/file-transcription-store";

function JobGroup({
  title,
  aside,
  items,
}: {
  aside?: ReactNode;
  items: readonly FileTranscriptionItem[];
  title: string;
}) {
  return (
    <section aria-label={title} className="flex flex-col gap-3">
      <div className="flex min-h-9 items-center gap-2 px-6">
        <h2 className="flex-1 font-medium text-[13.5px] text-e-fg-1">
          {title}
        </h2>
        {aside}
      </div>
      <ul className="flex flex-col">
        {items.map((item) => (
          <FileJobRow item={item} key={item.id} />
        ))}
      </ul>
    </section>
  );
}

const newestFirst = (items: readonly FileTranscriptionItem[]) =>
  [...items].sort((a, b) => b.timestamp - a.timestamp);

/** Files: drop zone, the file being transcribed now, and the ones that finished. */
export function FilesPage() {
  const items = useFileTranscriptionStore((state) => state.items);
  const clearCompleted = useFileTranscriptionStore(
    (state) => state.clearCompleted
  );
  const running = items.filter((item) => !isFinishedJob(item));
  const finishedGroups = groupByDay(
    newestFirst(items.filter(isFinishedJob)),
    (item) => new Date(item.timestamp),
    new Date()
  );
  return (
    <TooltipProvider>
      <DropZone />
      {running.length > 0 ? (
        <JobGroup
          aside={
            <span className="type-micro text-e-fg-3 tracking-[0.5px]">
              One file at a time
            </span>
          }
          items={running}
          title="Now"
        />
      ) : null}
      {finishedGroups.map((group, index) => (
        <JobGroup
          aside={
            index === 0 ? (
              <Button onClick={clearCompleted} variant="ghost">
                <DotIcon name="close" />
                Clear finished
              </Button>
            ) : null
          }
          items={group.items}
          key={group.key}
          title={group.label}
        />
      ))}
    </TooltipProvider>
  );
}
