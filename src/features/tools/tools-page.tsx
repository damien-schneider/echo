import { usePolishCatalog } from "@/components/settings/models/use-polish-catalog";
import { ChooseLanguageModelButton } from "@/features/models/language-model-link";
import { usePolishModel } from "@/features/polish/use-polish-model";
import { SettingsSection } from "@/features/settings/settings-section";
import { BuiltinPacks } from "@/features/tools/packs/builtin-packs";
import { OwnPacks } from "@/features/tools/packs/own-packs";
import { VoiceCommands } from "@/features/tools/voice-commands";
import { useSystemAbilities } from "@/hooks/use-system-abilities";
import { dataOr } from "@/lib/async/load-state";

const ModelNeeded = ({
  canRunVoiceCommands,
}: {
  canRunVoiceCommands: boolean;
}) => {
  const { catalog } = usePolishCatalog();
  const names = dataOr(catalog, null)
    ?.models.filter((model) => model.supports_voice_commands)
    .map((model) => model.name);
  const needed = names?.length
    ? names.join(" or ")
    : "a model that supports them";
  return (
    <SettingsSection
      action={<ChooseLanguageModelButton />}
      description={`Tools${canRunVoiceCommands ? " and voice commands" : ""} need ${needed}.`}
      title="Built in"
    />
  );
};

export const ToolsPage = () => {
  const { status } = usePolishModel();
  const { canRunVoiceCommands } = useSystemAbilities();
  const needsModel = status.model?.supports_voice_commands === false;
  return (
    <>
      <div className="flex flex-col gap-3">
        {needsModel ? (
          <ModelNeeded canRunVoiceCommands={canRunVoiceCommands} />
        ) : (
          <SettingsSection
            description="Ask for any of these in Chat and Echo does it."
            title="Built in"
          />
        )}
        <BuiltinPacks disabled={needsModel} />
      </div>
      <OwnPacks />
      {canRunVoiceCommands ? <VoiceCommands disabled={needsModel} /> : null}
    </>
  );
};
