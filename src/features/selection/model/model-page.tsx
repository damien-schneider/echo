import { Button } from "@ctrl-ui/react/ui/button";
import { usePolishCatalog } from "@/components/settings/models/use-polish-catalog";
import { polishCatalogRows } from "@/features/polish/polish-model-rows";
import { usePolishModel } from "@/features/polish/use-polish-model";
import { ModelFacts } from "@/features/selection/model/model-facts";
import { PolishModelOption } from "@/features/selection/model/model-option";
import { WhereItRuns } from "@/features/selection/model/where-it-runs";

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
        <Button onClick={retry} variant="surface">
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
    <section aria-label="Rewriting models" className="flex flex-col gap-7">
      <div className="flex flex-col gap-5">
        {rows.map((row) => (
          <PolishModelOption
            {...row}
            key={row.model.id}
            onRepair={() => run("repair_polish_model", row.model.id)}
            onSelect={() => run("select_polish_model", row.model.id)}
          />
        ))}
      </div>
      {activeModel ? (
        <ModelFacts model={activeModel} models={catalog.models} />
      ) : null}
    </section>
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
