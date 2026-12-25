import { Button } from "@ctrl-ui/react/ui/button";
import { useEffect } from "react";
import { cleanupStyles } from "@/features/dictate/clean-up/cleanup-styles";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { usePolishModel } from "@/features/polish/use-polish-model";
import { usePromptLibraryStore } from "@/features/prompts/prompt-library-store";
import {
  choiceFromPromptRef,
  promptRefFromChoice,
} from "@/features/prompts/prompt-surfaces";
import { ChoiceList, ChoiceRow } from "@/features/settings/choice-list";
import { thisDevice } from "@/lib/os";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

/** Clean-up runs on the rewriting model; say so when it isn't downloaded yet. */
const ModelNeeded = () => {
  const { status } = usePolishModel();
  const openPage = useNavigationStore((state) => state.openPage);
  if (status.state === "ready" || status.state === "loading") {
    return null;
  }
  return (
    <div className="flex items-center justify-between gap-4 px-6">
      <p className="type-row-desc text-e-fg-3">
        {`Clean-up uses the rewriting model, which isn’t on ${thisDevice()} yet.`}
      </p>
      <Button
        onClick={() => openPage("selection", "model")}
        size="md"
        variant="surface"
      >
        Get the model
      </Button>
    </div>
  );
};

export function CleanUpPage() {
  const library = usePromptLibraryStore((state) => state.library);
  const load = usePromptLibraryStore((state) => state.load);
  const current = useSetting("dictation_prompt");
  const updating = useIsSettingUpdating("dictation_prompt");
  const updateSetting = useSettingsStore((state) => state.updateSetting);
  useEffect(() => {
    load();
  }, [load]);
  const entries = library.status === "ready" ? library.entries : [];
  return (
    <div className="flex flex-col gap-3">
      <ChoiceList
        disabled={updating}
        onValueChange={(choice) =>
          updateSetting("dictation_prompt", promptRefFromChoice(choice))
        }
        title="Clean-up style"
        value={choiceFromPromptRef(current)}
      >
        {cleanupStyles(entries).map((style) => (
          <ChoiceRow
            description={style.example}
            key={style.value}
            title={style.label}
            value={style.value}
          />
        ))}
      </ChoiceList>
      {library.status === "error" ? (
        <p className="type-row-desc px-6 text-e-rec-text" role="alert">
          Couldn’t load your prompts. {library.message}
        </p>
      ) : null}
      {current ? <ModelNeeded /> : null}
    </div>
  );
}
