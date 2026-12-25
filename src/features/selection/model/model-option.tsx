import { Button } from "@ctrl-ui/react/ui/button";
import type { PolishCatalogModel } from "@/components/settings/models/use-polish-catalog";
import { DotIcon } from "@/components/ui/dot-icon";
import { DotProgress } from "@/components/ui/dot-progress";
import {
  type PolishModelRowInput,
  polishModelRowState,
} from "@/features/polish/polish-model-rows";
import { languagesShort } from "@/features/selection/model/model-facts";
import { ChoiceRow } from "@/features/settings/choice-list";
import { formatModelSize } from "@/lib/utils/format";

interface ModelOptionProps extends PolishModelRowInput {
  onRepair: () => Promise<void>;
  onSelect: () => Promise<void>;
}

type RowState = ReturnType<typeof polishModelRowState>;

const sizeText = (model: PolishCatalogModel, row: RowState) => {
  const size = formatModelSize(model.download_size_mb);
  if (!row.download) {
    return size;
  }
  const done = (model.download_size_mb * row.download.percentage) / 100;
  return `${formatModelSize(done)} / ${size}`;
};

/** The facts under the list give the languages of the model in use. */
const abilityText = (model: PolishCatalogModel, row: RowState) => {
  const languages = languagesShort(model.languages);
  if (row.isInUse || !languages) {
    return `${model.description}.`;
  }
  const unit = model.languages.kind === "count" ? " languages" : "";
  return `${model.description}. ${languages}${unit}.`;
};

const OptionAction = ({
  isBusy,
  onRepair,
  onSelect,
  row,
}: Pick<ModelOptionProps, "isBusy" | "onRepair" | "onSelect"> & {
  row: RowState;
}) => {
  const { action } = row;
  if (action.kind === "repair") {
    return (
      <Button disabled={isBusy} onClick={onRepair} size="md" variant="surface">
        <DotIcon name="redo" />
        Repair
      </Button>
    );
  }
  if (action.kind === "none" || row.isDownloading || action.label === "Use") {
    return null;
  }
  const isRetry = row.status?.tone === "error";
  return (
    <Button
      disabled={action.disabled}
      onClick={onSelect}
      size="md"
      variant="surface"
    >
      <DotIcon name={isRetry ? "redo" : "download"} />
      {isRetry ? "Retry" : action.label}
    </Button>
  );
};

const STATUS_TONES = { error: "error", muted: "status" } as const;

/** One rewriting model: pick it once downloaded, or get it. */
export function PolishModelOption(props: ModelOptionProps) {
  const { isBusy, model } = props;
  const row = polishModelRowState(props);
  return (
    <ChoiceRow
      action={<OptionAction {...props} row={row} />}
      description={row.status?.message ?? abilityText(model, row)}
      detail={sizeText(model, row)}
      disabled={isBusy || !model.is_downloaded}
      progress={
        row.download || row.isVerifying ? (
          <DotProgress
            label={`${model.name} ${row.download ? "download" : "verification"}`}
            value={row.download?.percentage ?? null}
          />
        ) : null
      }
      title={model.name}
      tone={row.status && STATUS_TONES[row.status.tone]}
      value={model.id}
    />
  );
}
