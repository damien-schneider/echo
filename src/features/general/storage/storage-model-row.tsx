import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import { ConfirmButton } from "@/features/controls/confirm-button";
import type {
  StorageAction,
  StorageEntry,
  StorageTone,
} from "@/features/general/storage/storage-entries";
import type { RowFailure } from "@/features/general/storage/use-storage-entries";
import { useHasChanged } from "@/hooks/use-has-changed";
import { formatModelSize } from "@/lib/utils/format";

const TONE_SWATCHES = {
  "chart-2": "bg-e-chart-2",
  "chart-3": "bg-e-chart-3",
  "chart-4": "bg-e-chart-4",
  "chart-5": "bg-e-chart-5",
  "fg-1": "bg-e-fg-1",
} as const satisfies Record<StorageTone, string>;

/** The swatch hangs in the left padding, so names and buttons line up with the page's text. */
export const STORAGE_ROW_CLASS = "flex items-center gap-3.5 py-2.5 pr-2.5 pl-7";

interface StorageModelRowProps {
  entry: StorageEntry;
  error: RowFailure | undefined;
  onAction: (action: StorageAction) => Promise<void>;
}

const RowAction = ({
  entry,
  onAction,
}: Omit<StorageModelRowProps, "error">) => {
  if (entry.action === null) {
    return null;
  }
  if (entry.action === "remove") {
    return (
      <ConfirmButton
        glyph="trash"
        label="Remove"
        onConfirm={() => onAction("remove")}
        subject={entry.name}
        variant="surface"
      />
    );
  }
  const { action } = entry;
  const label = action === "resume" ? "Resume" : "Download";
  return (
    <Button
      aria-label={`${label} ${entry.name}`}
      onClick={() => onAction(action)}
      size="md"
      variant="surface"
    >
      <DotIcon name="download" size={15} />
      {label}
    </Button>
  );
};

const RowText = ({ entry, error }: Omit<StorageModelRowProps, "onAction">) => (
  <div className="flex min-w-0 flex-1 flex-col gap-[5px]">
    <p className="type-row-label relative font-semibold text-e-fg-1">
      {entry.state === "missing" ? null : (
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
        // tabular-nums: "Downloading, 812 MB to go." ticks without jiggling
        "type-row-desc tabular-nums transition-colors duration-(--e-dur-2) ease-(--e-ease-out)",
        error ? "text-e-rec-text" : "text-e-fg-3"
      )}
      role={error ? "alert" : undefined}
    >
      {error?.message ?? entry.description}
    </p>
    {error?.detail ? (
      <p className="e-fade-in type-key break-words text-e-fg-3">
        {error.detail}
      </p>
    ) : null}
  </div>
);

export function StorageModelRow({
  entry,
  error,
  onAction,
}: StorageModelRowProps) {
  const sizeMb = entry.state === "missing" ? entry.totalMb : entry.diskMb;
  const actionFades = useHasChanged(entry.action);
  return (
    <li aria-label={entry.name} className={cn("group/row", STORAGE_ROW_CLASS)}>
      <RowText entry={entry} error={error} />
      {/* Steps aside while Remove asks for its second click and grows over it. */}
      <span className="type-mono w-[72px] shrink-0 whitespace-nowrap text-right text-e-fg-2 transition-opacity duration-(--e-dur-2) ease-(--e-ease-out) group-has-[[data-tone=danger]]/row:opacity-0">
        {sizeMb > 0 ? formatModelSize(sizeMb) : "—"}
      </span>
      {/* Same width with or without an action, so sizes line up down the list. */}
      <div className="relative h-9 w-[120px] shrink-0">
        <div
          className={cn("absolute right-0", actionFades && "e-fade-in")}
          key={entry.action ?? "none"}
        >
          <RowAction entry={entry} onAction={onAction} />
        </div>
      </div>
    </li>
  );
}
