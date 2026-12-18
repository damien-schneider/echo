import { ChoiceGroup, ChoiceItem } from "@/features/controls/choice-group";
import {
  type CleanupStyle,
  cleanupStyles,
} from "@/features/dictate/clean-up/cleanup-styles";
import { StagePanel } from "@/features/dictate/stage-panel";
import { ChooseLanguageModelButton } from "@/features/models/language-model-link";
import { usePolishModel } from "@/features/polish/use-polish-model";
import { PromptLibraryError } from "@/features/prompts/prompt-library-error";
import { useFreshPromptLibrary } from "@/features/prompts/prompt-library-store";
import {
  choiceFromPromptRef,
  promptRefFromChoice,
} from "@/features/prompts/prompt-surfaces";
import { ExampleText } from "@/features/settings/example-text";
import { thisDevice } from "@/lib/os";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

const StyleOption = ({ style }: { style: CleanupStyle }) => (
  <ChoiceItem className="mx-1 rounded-2xl" value={style.value}>
    {/* mx-1 + px-5: text stays on the column's 24 px line, the ring clears the clip. */}
    <ExampleText className="px-5" emphasis={style.emphasis} label={style.label}>
      {style.example}
    </ExampleText>
  </ChoiceItem>
);

/** Clean up runs on the language model; say so when it isn't ready yet. */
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
    <StagePanel spacing="loose">
      <ChoiceGroup
        className="flex flex-col gap-3.5"
        disabled={updating}
        label="Clean-up style"
        onChange={(choice) =>
          updateSetting("dictation_prompt", promptRefFromChoice(choice))
        }
        value={choiceFromPromptRef(current)}
      >
        {cleanupStyles(entries, current).map((style) => (
          <StyleOption key={style.value} style={style} />
        ))}
      </ChoiceGroup>
      {library.status === "error" ? (
        <PromptLibraryError detail={library.detail} />
      ) : null}
      {current ? <ModelNeeded /> : null}
    </StagePanel>
  );
}
