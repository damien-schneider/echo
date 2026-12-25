import { Button } from "@ctrl-ui/react/ui/button";
import { usePolishCatalog } from "@/components/settings/models/use-polish-catalog";
import {
  type PolishModelRowInput,
  polishCatalogRows,
} from "@/features/polish/polish-model-rows";
import { usePolishModel } from "@/features/polish/use-polish-model";
import { ModelFacts } from "@/features/selection/model/model-facts";
import { PolishModelOption } from "@/features/selection/model/model-option";
import { WhereItRuns } from "@/features/selection/model/where-it-runs";
import { ChoiceList } from "@/features/settings/choice-list";
import { thisDevice } from "@/lib/os";

/** The model being switched to, else the one in use. */
const pickedModelId = (rows: readonly PolishModelRowInput[]) => {
  const downloaded = rows.filter((row) => row.model.is_downloaded);
  const picked =
    downloaded.find((row) => row.isSelecting) ??
    downloaded.find((row) => row.model.is_active);
  return picked?.model.id ?? null;
};

const RewritingModels = () => {
  const { status } = usePolishModel();
  const { action, actionError, catalog, catalogError, retry, run, transfers } =
    usePolishCatalog();
  if (catalogError) {
    return (
      <div className="flex items-center gap-3 px-6">
        <p className="type-row-desc flex-1 text-e-rec-text" role="alert">
          {catalogError}
        </p>
        <Button onClick={retry} size="md" variant="surface">
          Retry
        </Button>
      </div>
    );
  }
  if (!catalog) {
    return (
      <p className="type-row-desc px-6 text-e-fg-3" role="status">
        Loading language models…
      </p>
    );
  }
  const activeModel = catalog.models.find((model) => model.is_active);
  const rows = polishCatalogRows({
    action,
    actionError,
    catalog,
    status,
    transfers,
  });
  return (
    <div className="flex flex-col gap-5">
      <ChoiceList
        description={`Rewrites, answers and summarizes, on ${thisDevice()}.`}
        onValueChange={(id) => run("select_polish_model", id)}
        title="Rewriting model"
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
      {activeModel ? (
        <ModelFacts model={activeModel} models={catalog.models} />
      ) : null}
    </div>
  );
};

export function ModelPage() {
  return (
    <>
      <RewritingModels />
      <WhereItRuns />
    </>
  );
}
