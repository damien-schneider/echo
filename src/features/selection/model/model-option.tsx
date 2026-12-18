import type { PolishCatalogModel } from "@/components/settings/models/use-polish-catalog";
import { DotProgress } from "@/components/ui/dot-progress";
import {
  ModelAction,
  type ModelActionKind,
  ModelOption,
} from "@/features/models/model-option";
import {
  type PolishModelRowInput,
  polishModelRowState,
} from "@/features/polish/polish-model-rows";
import { languagesShort } from "@/features/selection/model/model-facts";
import { formatModelSize } from "@/lib/utils/format";

interface PolishModelOptionProps extends PolishModelRowInput {
  onRepair: () => Promise<void>;
  onSelect: () => Promise<void>;
}

type RowState = ReturnType<typeof polishModelRowState>;

const specText = (model: PolishCatalogModel, row: RowState) => {
  if (row.transferSpec) {
    return row.transferSpec;
  }
  const size = formatModelSize(model.download_size_mb);
  const languages = languagesShort(model.languages);
  if (row.isInUse || !languages) {
    return size;
  }
  return model.languages.kind === "count"
    ? `${size} · ${languages} languages`
    : `${size} · ${languages}`;
};

/** Download, Resume, Retry, or Use after a failed switch; a ready model is switched to by clicking it. */
const actionKind = (row: RowState): ModelActionKind | null => {
  if (row.action.kind === "repair") {
    return "repair";
  }
  if (row.action.kind === "none" || row.isDownloading) {
    return null;
  }
  if (row.status?.tone === "error") {
    return row.action.label === "Use" ? "use" : "retry";
  }
  if (row.action.label === "Download") {
    return "download";
  }
  return row.action.label === "Resume" ? "resume" : null;
};

const optionLabel = (name: string, row: RowState) => {
  if (row.isInUse) {
    return `${name} · In use`;
  }
  return row.isDownloading ? `${name} · Downloading` : name;
};

const canSwitchTo = (row: RowState) =>
  row.action.kind === "model" &&
  row.action.label === "Use" &&
  !row.action.disabled &&
  row.status?.tone !== "error";

export function PolishModelOption(props: PolishModelOptionProps) {
  const { model, onRepair, onSelect } = props;
  const row = polishModelRowState(props);
  const kind = actionKind(row);
  const run = () => {
    (kind === "repair" ? onRepair() : onSelect()).catch(() => undefined);
  };
  return (
    <ModelOption
      action={
        kind ? (
          <ModelAction
            disabled={row.action.kind === "model" && row.action.disabled}
            kind={kind}
            name={model.name}
            onClick={run}
          />
        ) : null
      }
      inUse={row.isInUse}
      label={optionLabel(model.name, row)}
      name={model.name}
      onSelect={canSwitchTo(row) ? run : undefined}
      progress={
        row.progress ? (
          <DotProgress
            label={`${model.name} download`}
            value={row.progress.percentage}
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
