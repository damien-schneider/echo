import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@/components/ui/dot-icon";
import { DaySection } from "@/features/entry-list/day-section";
import { DropZone } from "@/features/history/files/drop-zone";
import { FileJobRow } from "@/features/history/files/file-job-row";
import { groupByDay } from "@/lib/utils/time-format";
import {
  type FileTranscriptionItem,
  isFinishedJob,
  useFileTranscriptionStore,
} from "@/stores/file-transcription-store";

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
    <>
      <DropZone />
      {running.length > 0 ? (
        <DaySection
          action={
            <span className="type-micro text-e-fg-3">One file at a time</span>
          }
          title="Now"
        >
          {running.map((item) => (
            <FileJobRow item={item} key={item.id} />
          ))}
        </DaySection>
      ) : null}
      {finishedGroups.map((group, index) => (
        <DaySection
          action={
            index === 0 ? (
              <Button onClick={clearCompleted} size="md" variant="ghost">
                <DotIcon name="close" />
                Clear finished
              </Button>
            ) : null
          }
          key={group.key}
          title={group.label}
        >
          {group.items.map((item) => (
            <FileJobRow item={item} key={item.id} />
          ))}
        </DaySection>
      ))}
    </>
  );
}
