import { Button } from "@ctrl-ui/react/ui/button";
import type { PolishCatalogModel } from "@/components/settings/models/use-polish-catalog";
import { DotIcon } from "@/components/ui/dot-icon";
import {
  type PolishModelRowInput,
  polishModelRowState,
} from "@/features/polish/polish-model-rows";
import { DotProgress } from "@/features/selection/dot-progress";
import { languagesShort } from "@/features/selection/model/model-facts";
import { cn } from "@/lib/utils";
import { formatModelSize } from "@/lib/utils/format";

interface ModelOptionProps extends PolishModelRowInput {
  onRepair: () => Promise<void>;
  onSelect: () => Promise<void>;
}

type RowState = ReturnType<typeof polishModelRowState>;

const ACTION_GLYPHS = {
  Download: "download",
  Downloading: "download",
  Resume: "download",
  Use: "check",
} as const;

const specText = (model: PolishCatalogModel, row: RowState) => {
  const size = formatModelSize(model.download_size_mb);
  if (row.download) {
    const done = (model.download_size_mb * row.download.percentage) / 100;
    return `${formatModelSize(done)} / ${size}`;
  }
  const languages = languagesShort(model.languages);
  if (row.isInUse || !languages) {
    return size;
  }
  return model.languages.kind === "count"
    ? `${size} · ${languages} languages`
    : `${size} · ${languages}`;
};

const OptionAction = ({
  isBusy,
  onRepair,
  onSelect,
  row,
}: Pick<ModelOptionProps, "isBusy" | "onRepair" | "onSelect"> & {
  row: RowState;
}) => {
  if (row.action.kind === "repair") {
    return (
      <Button disabled={isBusy} onClick={onRepair} variant="surface">
        <DotIcon name="redo" />
        Repair
      </Button>
    );
  }
  if (row.action.kind === "none" || row.isDownloading) {
    return null;
  }
  const isRetry = row.status?.tone === "error" && row.action.label !== "Use";
  const glyph = isRetry ? "redo" : ACTION_GLYPHS[row.action.label];
  return (
    <Button disabled={row.action.disabled} onClick={onSelect} variant="surface">
      <DotIcon name={glyph} />
      {isRetry ? "Retry" : row.action.label}
    </Button>
  );
};

/** One rewriting model: name, footprint, what it is doing, and its one action. */
export function ModelOption(props: ModelOptionProps) {
  const { model } = props;
  const row = polishModelRowState(props);
  return (
    <article aria-label={model.name} className="flex flex-col gap-1.5 px-6">
      <div className="flex items-center justify-between gap-3 font-mono text-[10.5px] uppercase">
        <h3
          className={cn(
            "tracking-[1px]",
            row.isInUse ? "text-e-fg-1" : "text-e-fg-2"
          )}
        >
          {row.isInUse ? `${model.name} · In use` : model.name}
        </h3>
        <span className="text-e-fg-3">{specText(model, row)}</span>
      </div>
      <div className="flex min-h-9 items-center gap-3">
        <p
          className={cn(
            "flex-1 leading-normal",
            row.isInUse && !row.status
              ? "type-body-lg text-e-fg-1"
              : "text-[14px] text-e-fg-2",
            row.status?.tone === "error" && "text-e-rec-text"
          )}
          role={row.status ? "status" : undefined}
        >
          {row.status?.message ?? model.description}
        </p>
        <OptionAction
          isBusy={props.isBusy}
          onRepair={props.onRepair}
          onSelect={props.onSelect}
          row={row}
        />
      </div>
      {row.download || row.isVerifying ? (
        <DotProgress
          label={`${model.name} ${row.download ? "download" : "verification"}`}
          percentage={row.download?.percentage}
        />
      ) : null}
    </article>
  );
}
