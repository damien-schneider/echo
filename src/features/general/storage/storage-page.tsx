import { StorageBar } from "@/features/general/storage/bar/storage-bar";
import {
  type StorageEntry,
  splitSize,
  summarizeStorage,
} from "@/features/general/storage/storage-entries";
import { StorageModelRow } from "@/features/general/storage/storage-model-row";
import { useStorageEntries } from "@/features/general/storage/use-storage-entries";
import { CouldntLoad } from "@/features/load-states/couldnt-load";
import { InfoList } from "@/features/settings/setting-row";
import { StatFigure } from "@/features/settings/stat-figure";
import { thisDevice } from "@/lib/os";

const LOADING_ROWS = ["row-1", "row-2", "row-3", "row-4"] as const;

// The ready page's rows at their real height, so nothing moves when the sizes land.
const MeasuringRows = () => (
  <ul aria-hidden="true" className="flex flex-col px-5 py-1">
    {LOADING_ROWS.map((id) => (
      <li className="flex items-center gap-3.5 px-1 py-2.5" key={id}>
        <div className="flex min-w-0 flex-1 flex-col gap-[5px]">
          <span className="flex h-[20px] items-center">
            <span className="h-2.5 w-28 rounded-full bg-e-fill-2 motion-safe:animate-pulse" />
          </span>
          <span className="flex h-[17.5px] items-center">
            <span className="h-2 w-52 max-w-full rounded-full bg-e-fill-2 motion-safe:animate-pulse" />
          </span>
        </div>
        <span className="h-9 w-[206px] shrink-0" />
      </li>
    ))}
  </ul>
);

interface StorageSummaryProps {
  entries: StorageEntry[];
  measuring: boolean;
}

const StorageSummary = ({ entries, measuring }: StorageSummaryProps) => {
  const summary = summarizeStorage(entries);
  const used = splitSize(summary.usedMb);
  const pending = splitSize(summary.pendingMb);
  return (
    <div className="flex flex-col gap-[18px] px-6 pt-2 pb-1">
      <div className="flex items-end justify-between gap-4">
        <StatFigure
          caption={`On ${thisDevice()}`}
          unit={measuring ? undefined : used.unit}
          value={measuring ? "—" : used.value}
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
      {measuring ? (
        <div className="h-3 w-full rounded-full bg-e-fill-1" />
      ) : (
        <StorageBar entries={entries} />
      )}
    </div>
  );
};

type StorageModelsProps = StorageSummaryProps &
  Pick<ReturnType<typeof useStorageEntries>, "act" | "rowError">;

const StorageModels = ({
  act,
  entries,
  measuring,
  rowError,
}: StorageModelsProps) => {
  if (measuring) {
    return (
      <>
        <p className="sr-only" role="status">
          Measuring your models…
        </p>
        <MeasuringRows />
      </>
    );
  }
  if (entries.length === 0) {
    return (
      <p className="type-row-desc px-6 text-e-fg-3" role="status">
        {`No models on ${thisDevice()} yet.`}
      </p>
    );
  }
  return (
    <InfoList label="Models on disk">
      {entries.map((entry) => (
        <StorageModelRow
          entry={entry}
          error={rowError(entry)}
          key={entry.id}
          onAction={(action) => act(entry, action)}
        />
      ))}
    </InfoList>
  );
};

export function StoragePage() {
  const { act, entries, failure, isLoading, retry, rowError } =
    useStorageEntries();
  // a total missing one source would jump when it lands, so measure until all are in
  const measuring = isLoading;
  if (failure && entries.length === 0 && !isLoading) {
    return (
      <CouldntLoad
        detail={failure.detail}
        onRetry={retry}
        subject="your models"
      />
    );
  }
  return (
    <section
      aria-busy={measuring}
      aria-label="Storage"
      className="flex flex-col gap-3"
    >
      <StorageSummary entries={entries} measuring={measuring} />
      {failure ? (
        <div className="flex px-6">
          <CouldntLoad
            detail={failure.detail}
            layout="inline"
            onRetry={retry}
            subject="all of your models"
          />
        </div>
      ) : null}
      <StorageModels
        act={act}
        entries={entries}
        measuring={measuring}
        rowError={rowError}
      />
    </section>
  );
}
