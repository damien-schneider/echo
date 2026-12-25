import { cleanupStyles } from "@/features/dictate/clean-up/cleanup-styles";
import { ChooseLanguageModelButton } from "@/features/models/language-model-link";
import { usePolishModel } from "@/features/polish/use-polish-model";
import { PromptLibraryError } from "@/features/prompts/prompt-library-error";
import { useFreshPromptLibrary } from "@/features/prompts/prompt-library-store";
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

const ModelNeeded = () => {
  const { status } = usePolishModel();
  if (status.state === "ready" || status.state === "loading") {
    return null;
  }
  return (
    <div className="flex items-center justify-between gap-4 px-6">
      <p className="type-row-desc text-e-fg-3">
        {status.state === "not_downloaded"
          ? `Clean up uses the language model, which isn’t on ${thisDevice()} yet.`
          : "Clean up uses the language model, which isn’t ready yet."}
      </p>
      <ChooseLanguageModelButton />
    </div>
  );
};

export function CleanUpPage() {
  const library = useFreshPromptLibrary();
  const current = useSetting("dictation_prompt");
  const updating = useIsSettingUpdating("dictation_prompt");
  const updateSetting = useSettingsStore((state) => state.updateSetting);
  const entries = library.status === "ready" ? library.data : [];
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
        <PromptLibraryError detail={library.detail} />
      ) : null}
      {current ? <ModelNeeded /> : null}
    </div>
  );
}
