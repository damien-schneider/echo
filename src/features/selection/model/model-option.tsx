import type { PolishCatalogModel } from "@/components/settings/models/use-polish-catalog";
import { DotProgress } from "@/components/ui/dot-progress";
import {
  ModelAction,
  type ModelActionKind,
} from "@/features/models/model-action";
import {
  type PolishModelRowInput,
  polishModelRowState,
} from "@/features/polish/polish-model-rows";
import { languagesShort } from "@/features/selection/model/model-facts";
import { ChoiceRow } from "@/features/settings/choice-list";
import { formatModelSize } from "@/lib/utils/format";

interface PolishModelOptionProps extends PolishModelRowInput {
  onRepair: () => Promise<void>;
  onSelect: () => Promise<void>;
}

type RowState = ReturnType<typeof polishModelRowState>;

/** The facts under the list give the languages of the model in use. */
const abilityText = (model: PolishCatalogModel, row: RowState) => {
  const languages = languagesShort(model.languages);
  if (row.isInUse || !languages) {
    return model.description;
  }
  const unit = model.languages.kind === "count" ? " languages" : "";
  return `${model.description} ${languages}${unit}.`;
};

/** Null once downloaded: a click on the row switches to it, or retries a failed switch. */
const actionKind = ({
  action,
  isDownloading,
  status,
}: RowState): ModelActionKind | null => {
  if (action.kind === "repair") {
    return "repair";
  }
  if (action.kind === "none" || isDownloading || action.label === "Use") {
    return null;
  }
  if (status?.tone === "error") {
    return "retry";
  }
  return action.label === "Resume" ? "resume" : "download";
};

const STATUS_TONES = { error: "error", muted: "status" } as const;

export function PolishModelOption(props: PolishModelOptionProps) {
  const { isBusy, model, onRepair, onSelect } = props;
  const row = polishModelRowState(props);
  const kind = actionKind(row);
  return (
    <ChoiceRow
      action={
        kind ? (
          <ModelAction
            disabled={isBusy}
            kind={kind}
            name={model.name}
            onClick={kind === "repair" ? onRepair : onSelect}
          />
        ) : null
      }
      description={row.status?.message ?? abilityText(model, row)}
      detail={row.transferSpec ?? formatModelSize(model.download_size_mb)}
      disabled={isBusy || !model.is_downloaded}
      progress={
        row.progress ? (
          <DotProgress
            label={`${model.name} download`}
            value={row.progress.percentage}
          />
        ) : null
      }
      title={model.name}
      tone={row.status && STATUS_TONES[row.status.tone]}
      value={model.id}
    />
  );
}
