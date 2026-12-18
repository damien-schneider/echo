import { usePolishCatalog } from "@/components/settings/models/use-polish-catalog";
import { CouldntLoad } from "@/features/load-states/couldnt-load";
import { ModelOption } from "@/features/models/model-option";
import { polishCatalogRows } from "@/features/polish/polish-model-rows";
import { usePolishModel } from "@/features/polish/use-polish-model";
import { ModelFacts } from "@/features/selection/model/model-facts";
import { PolishModelOption } from "@/features/selection/model/model-option";
import { WhereItRuns } from "@/features/selection/model/where-it-runs";

const LOADING_ROWS = ["loading-1", "loading-2", "loading-3"] as const;

// Rows of the real height, so the list doesn't jump when the catalog lands.
const LoadingModels = () => (
  <div aria-busy="true" className="flex flex-col gap-3.5" role="status">
    {LOADING_ROWS.map((id) => (
      <ModelOption inUse={false} key={id} label="" name={id} spec="">
        {id === LOADING_ROWS[0] ? "Loading language models…" : "\u00a0"}
      </ModelOption>
    ))}
  </div>
);

function LanguageModels() {
  const { status } = usePolishModel();
  const {
    action,
    actionError,
    catalog: load,
    retry,
    run,
    transfers,
  } = usePolishCatalog();
  if (load.status === "error") {
    return (
      <CouldntLoad
        detail={load.detail}
        onRetry={retry}
        subject="the language models"
      />
    );
  }
  if (load.status === "loading") {
    return <LoadingModels />;
  }
  const catalog = load.data;
  const activeModel = catalog.models.find((model) => model.is_active);
  const rows = polishCatalogRows({
    action,
    actionError,
    catalog,
    status,
    transfers,
  });
  return (
    <section aria-label="Language models" className="flex flex-col gap-7">
      <div className="flex flex-col gap-3.5">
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
}

export function ModelPage() {
  return (
    <>
      <LanguageModels />
      <WhereItRuns />
    </>
  );
}
