import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Button } from "@ctrl-ui/react/ui/button";
import { useEffect } from "react";
import {
  type CleanupStyle,
  cleanupStyles,
} from "@/features/dictate/clean-up/cleanup-styles";
import { StagePanel } from "@/features/dictate/stage-panel";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { usePolishModel } from "@/features/polish/use-polish-model";
import { usePromptLibraryStore } from "@/features/prompts/prompt-library-store";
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
  <Radio.Root
    className="cursor-pointer rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-e-edge-strong data-disabled:cursor-default"
    render={<div />}
    value={style.value}
  >
    <ExampleText emphasis={style.emphasis} label={style.label}>
      {style.example}
    </ExampleText>
  </Radio.Root>
);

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
        size="sm"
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
    <StagePanel spacing="loose">
      <RadioGroup
        aria-label="Clean-up style"
        className="flex flex-col gap-3.5"
        disabled={updating}
        onValueChange={(choice: string) =>
          updateSetting("dictation_prompt", promptRefFromChoice(choice))
        }
        value={choiceFromPromptRef(current)}
      >
        {cleanupStyles(entries, current).map((style) => (
          <StyleOption key={style.value} style={style} />
        ))}
      </RadioGroup>
      {library.status === "error" ? (
        <p className="type-row-desc px-6 text-e-rec-text" role="alert">
          Couldn’t load your prompts. {library.message}
        </p>
      ) : null}
      {current ? <ModelNeeded /> : null}
    </StagePanel>
  );
}
