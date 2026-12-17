import { Button } from "@ctrl-ui/react/ui/button";
import { ModelOption } from "@/components/model-selector/model-option";
import type { PolishCatalogModel } from "@/components/settings/models/use-polish-catalog";
import { DotIcon } from "@/components/ui/dot-icon";
import { DotProgress } from "@/components/ui/dot-progress";
import {
  type PolishModelRowInput,
  polishModelRowState,
} from "@/features/polish/polish-model-rows";
import { languagesShort } from "@/features/selection/model/model-facts";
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
export function PolishModelOption(props: ModelOptionProps) {
  const { model } = props;
  const row = polishModelRowState(props);
  return (
    <ModelOption
      action={
        <OptionAction
          isBusy={props.isBusy}
          onRepair={props.onRepair}
          onSelect={props.onSelect}
          row={row}
        />
      }
      inUse={row.isInUse}
      label={row.isInUse ? `${model.name} · In use` : model.name}
      name={model.name}
      progress={
        row.download || row.isVerifying ? (
          <DotProgress
            label={`${model.name} ${row.download ? "download" : "verification"}`}
            value={row.download?.percentage ?? null}
          />
        ) : null
      }
      spec={specText(model, row)}
      tone={row.status && (row.status.tone === "error" ? "error" : "status")}
    >
      {row.status?.message ?? model.description}
    </ModelOption>
  );
}
