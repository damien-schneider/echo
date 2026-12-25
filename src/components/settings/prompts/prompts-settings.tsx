import { Button } from "@ctrl-ui/react/ui/button";
import { useEffect } from "react";
import { usePolishCatalog } from "@/components/settings/models/use-polish-catalog";
import {
  NewPromptButton,
  PromptList,
} from "@/components/settings/prompts/prompt-list";
import { VoiceCommandsSettings } from "@/components/settings/prompts/voice-commands";
import { usePolishModel } from "@/features/polish/use-polish-model";
import { usePromptLibraryStore } from "@/features/prompts/prompt-library-store";
import { SettingsSection } from "@/features/settings/settings-section";
import { getNormalizedOsPlatform } from "@/lib/os";
import { useSettingsStore } from "@/stores/settings-store";

// Linux has no focus probe, so Echo never learns that no text field has focus.
const voiceCommandsAreAvailable = getNormalizedOsPlatform() !== "linux";

/** Loads the prompt library and the settings that point at it; the island changes both. */
export const useFreshPromptLibrary = () => {
  const library = usePromptLibraryStore((s) => s.library);
  const load = usePromptLibraryStore((s) => s.load);
  const refreshSettings = useSettingsStore((s) => s.refreshSettings);
  useEffect(() => {
    load();
    refreshSettings();
  }, [load, refreshSettings]);
  return { library, retry: load };
};

const PromptLibraryState = () => {
  const { library, retry } = useFreshPromptLibrary();
  if (library.status === "loading") {
    return (
      <p className="type-row-desc px-6 text-e-fg-3" role="status">
        Loading prompts…
      </p>
    );
  }
  if (library.status === "error") {
    return (
      <div className="flex items-center gap-3 px-6">
        <p className="type-row-desc flex-1 text-e-rec-text" role="alert">
          Couldn't load prompts: {library.message}
        </p>
        <Button onClick={retry} size="md" variant="surface">
          Retry
        </Button>
      </div>
    );
  }
  return <PromptList entries={library.entries} />;
};

const VoiceCommandModelNeeded = () => {
  const { catalog } = usePolishCatalog();
  const names = catalog?.models
    .filter((model) => model.supports_voice_commands)
    .map((model) => model.name);
  return (
    <VoiceCommandsSettings
      requiredModel={
        names?.length ? names.join(" or ") : "a model that supports them"
      }
    />
  );
};

const VoiceCommands = ({ supported }: { supported: boolean | undefined }) =>
  supported === false ? <VoiceCommandModelNeeded /> : <VoiceCommandsSettings />;

export const PromptsSettings = () => {
  const { status } = usePolishModel();
  return (
    <>
      <div className="flex flex-col gap-3">
        <SettingsSection
          action={<NewPromptButton />}
          description="Instructions you write once and reuse on any text."
          title="Your prompts"
        />
        <PromptLibraryState />
      </div>
      {voiceCommandsAreAvailable ? (
        <VoiceCommands supported={status.model?.supports_voice_commands} />
      ) : null}
    </>
  );
};
