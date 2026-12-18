import { cn } from "@ctrl-ui/react/lib/cn";
import { usePolishCatalog } from "@/components/settings/models/use-polish-catalog";
import {
  NewPromptButton,
  PromptList,
  PromptListSkeleton,
} from "@/components/settings/prompts/prompt-list";
import { VoiceCommandsSettings } from "@/components/settings/prompts/voice-commands";
import { usePolishModel } from "@/features/polish/use-polish-model";
import { PromptLibraryError } from "@/features/prompts/prompt-library-error";
import { useFreshPromptLibrary } from "@/features/prompts/prompt-library-store";
import { SettingsSection } from "@/features/settings/settings-section";
import { useHasChanged } from "@/hooks/use-has-changed";
import { dataOr } from "@/lib/async/load-state";
import { getNormalizedOsPlatform } from "@/lib/os";

// Linux has no focus probe, so Echo never learns that no text field has focus.
const voiceCommandsAreAvailable = getNormalizedOsPlatform() !== "linux";

const PromptLibraryState = () => {
  const library = useFreshPromptLibrary();
  const arrived = useHasChanged(library.status);
  if (library.status === "loading") {
    return <PromptListSkeleton />;
  }
  if (library.status === "error") {
    return <PromptLibraryError detail={library.detail} />;
  }
  return (
    <div className={cn(arrived && "e-fade-in")}>
      <PromptList entries={library.data} />
    </div>
  );
};

const VoiceCommandModelNeeded = () => {
  const { catalog } = usePolishCatalog();
  const names = dataOr(catalog, null)
    ?.models.filter((model) => model.supports_voice_commands)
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
