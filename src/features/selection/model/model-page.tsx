import {
  type PolishCatalog,
  usePolishCatalog,
} from "@/components/settings/models/use-polish-catalog";
import { CouldntLoad } from "@/features/load-states/couldnt-load";
import {
  type PolishModelRowInput,
  polishCatalogRows,
} from "@/features/polish/polish-model-rows";
import { usePolishModel } from "@/features/polish/use-polish-model";
import { ModelFacts } from "@/features/selection/model/model-facts";
import { PolishModelOption } from "@/features/selection/model/model-option";
import { WhereItRuns } from "@/features/selection/model/where-it-runs";
import { ChoiceList } from "@/features/settings/choice-list";
import { ChoiceListSkeleton } from "@/features/settings/choice-list-skeleton";
import { thisDevice } from "@/lib/os";
import type { PolishStatus } from "@/lib/types";

const LANGUAGE_MODEL = {
  description: `Rewrites, answers and summarizes, on ${thisDevice()}.`,
  title: "Language model",
};

const LOADING_ROWS = ["loading-1", "loading-2", "loading-3"] as const;

/** The model being switched to, else the one in use. */
const pickedModelId = (rows: readonly PolishModelRowInput[]) => {
  const downloaded = rows.filter((row) => row.model.is_downloaded);
  const picked =
    downloaded.find((row) => row.isSelecting) ??
    downloaded.find((row) => row.model.is_active);
  return picked?.model.id ?? null;
};

type CatalogState = ReturnType<typeof usePolishCatalog>;

interface LoadedModelsProps extends Omit<CatalogState, "catalog" | "retry"> {
  catalog: PolishCatalog;
  status: PolishStatus;
}

function LoadedModels({ run, ...state }: LoadedModelsProps) {
  const { models } = state.catalog;
  const activeModel = models.find((model) => model.is_active);
  const rows = polishCatalogRows(state);
  return (
    <div className="flex flex-col gap-5">
      <ChoiceList
        {...LANGUAGE_MODEL}
        onValueChange={(id) => run("select_polish_model", id)}
        value={pickedModelId(rows)}
      >
        {rows.map((row) => (
          <PolishModelOption
            {...row}
            key={row.model.id}
            onRepair={() => run("repair_polish_model", row.model.id)}
            onSelect={() => run("select_polish_model", row.model.id)}
          />
        ))}
      </ChoiceList>
      {activeModel ? <ModelFacts model={activeModel} models={models} /> : null}
    </div>
  );
}

function LanguageModels() {
  const { status } = usePolishModel();
  const { catalog, retry, ...catalogState } = usePolishCatalog();
  if (catalog.status === "loading") {
    return (
      <ChoiceListSkeleton
        {...LANGUAGE_MODEL}
        message="Loading language models…"
        rows={LOADING_ROWS}
      />
    );
  }
  if (catalog.status === "error") {
    return (
      <CouldntLoad
        detail={catalog.detail}
        onRetry={retry}
        subject="the language models"
      />
    );
  }
  return (
    <LoadedModels {...catalogState} catalog={catalog.data} status={status} />
  );
}

export function ModelPage() {
  return (
    <>
      <LanguageModels />
      <WhereItRuns />
    </>
  );
}
