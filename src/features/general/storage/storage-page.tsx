import { Button } from "@ctrl-ui/react/ui/button";
import { StorageBar } from "@/features/general/storage/storage-bar";
import {
  splitSize,
  summarizeStorage,
} from "@/features/general/storage/storage-entries";
import { StorageModelRow } from "@/features/general/storage/storage-model-row";
import { useStorageEntries } from "@/features/general/storage/use-storage-entries";
import { StatFigure } from "@/features/settings/stat-figure";
import { thisDevice } from "@/lib/os";

const StorageNotice = ({
  children,
  onRetry,
}: {
  children: string;
  onRetry?: () => void;
}) => (
  <div className="flex items-center justify-between gap-3 px-6">
    <p
      className="type-row-desc text-e-fg-3"
      role={onRetry ? "alert" : "status"}
    >
      {children}
    </p>
    {onRetry ? (
      <Button onClick={onRetry} size="md" variant="surface">
        Try again
      </Button>
    ) : null}
  </div>
);

export function StoragePage() {
  const { act, entries, error, isLoading, retry, rowError } =
    useStorageEntries();
  if (isLoading && entries.length === 0) {
    return <StorageNotice>Measuring your models…</StorageNotice>;
  }
  const summary = summarizeStorage(entries);
  const used = splitSize(summary.usedMb);
  const pending = splitSize(summary.pendingMb);
  return (
    <section aria-label="Storage" className="flex flex-col gap-3">
      <div className="flex flex-col gap-[18px] px-6 pt-2 pb-1">
        <div className="flex items-end justify-between gap-4">
          <StatFigure
            caption={`On ${thisDevice()}`}
            unit={used.unit}
            value={used.value}
          />
          {summary.pendingCaption ? (
            <StatFigure
              align="end"
              caption={summary.pendingCaption}
              unit={pending.unit}
              value={`+${pending.value}`}
            />
          ) : null}
        </div>
        {entries.length > 0 ? <StorageBar entries={entries} /> : null}
      </div>
      {error ? <StorageNotice onRetry={retry}>{error}</StorageNotice> : null}
      {entries.length === 0 && !error ? (
        <StorageNotice>{`No models on ${thisDevice()} yet.`}</StorageNotice>
      ) : (
        <ul
          aria-label="Models on disk"
          className="settings-panel flex flex-col"
        >
          {entries.map((entry) => (
            <StorageModelRow
              entry={entry}
              error={rowError(entry)}
              key={entry.id}
              onAction={(action) => act(entry, action)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
