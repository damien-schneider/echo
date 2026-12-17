import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@/components/ui/dot-icon";
import { ConfirmButton } from "@/features/general/controls/confirm-button";
import type {
  StorageAction,
  StorageEntry,
  StorageTone,
} from "@/features/general/storage/storage-entries";
import { cn } from "@/lib/utils";
import { formatModelSize } from "@/lib/utils/format";

const TONE_SWATCHES = {
  "chart-2": "bg-e-chart-2",
  "chart-3": "bg-e-chart-3",
  "chart-4": "bg-e-chart-4",
  "chart-5": "bg-e-chart-5",
  "fg-1": "bg-e-fg-1",
} as const satisfies Record<StorageTone, string>;

interface StorageModelRowProps {
  entry: StorageEntry;
  error: string | undefined;
  onAction: (action: StorageAction) => Promise<void>;
}

const RowAction = ({
  entry,
  onAction,
}: Omit<StorageModelRowProps, "error">) => {
  if (entry.action === "remove") {
    return (
      <ConfirmButton
        glyph="trash"
        label="Remove"
        onConfirm={() => onAction("remove")}
        subject={entry.name}
      />
    );
  }
  if (entry.action === null) {
    return <span className="w-20 shrink-0" />;
  }
  const { action } = entry;
  const label = action === "resume" ? "Resume" : "Download";
  return (
    <Button
      aria-label={`${label} ${entry.name}`}
      onClick={() => onAction(action)}
      size="md"
      variant="ghost"
    >
      <DotIcon name="download" size={15} />
      {label}
    </Button>
  );
};

/** A model's colour key, what it is for, its size on disk, and the one action it allows. */
export function StorageModelRow({
  entry,
  error,
  onAction,
}: StorageModelRowProps) {
  const isMissing = entry.state === "missing";
  return (
    <li
      aria-label={entry.name}
      className="flex items-center gap-3.5 px-1 py-2.5"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-[5px]">
        <p className="relative font-semibold text-[13.5px] text-e-fg-1">
          {isMissing ? null : (
            <span
              aria-hidden="true"
              className={cn(
                "absolute top-1.5 -left-[18px] h-1.5 w-3 rounded-[2px]",
                TONE_SWATCHES[entry.tone]
              )}
            />
          )}
          {entry.name}
        </p>
        <p
          className={cn(
            "type-row-desc",
            error ? "text-e-rec-text" : "text-e-fg-3"
          )}
          role={error ? "alert" : undefined}
        >
          {error ?? entry.description}
        </p>
      </div>
      <span className="w-[72px] shrink-0 text-right font-mono text-[12px] text-e-fg-2 tabular-nums">
        {isMissing
          ? formatModelSize(entry.totalMb)
          : formatModelSize(entry.diskMb)}
      </span>
      <RowAction entry={entry} onAction={onAction} />
    </li>
  );
}
