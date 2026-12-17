import { Button } from "@ctrl-ui/react/ui/button";
import { Switch } from "@ctrl-ui/react/ui/switch";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { InfoList, InfoRow, RowTag } from "@/features/selection/info-list";
import { SettingsSection } from "@/features/settings/settings-section";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

const VOICE_COMMANDS = [
  { description: "Opens an app.", example: "“Open Safari”", kind: "Open app" },
  {
    description: "Adds a note in Notes.",
    example: "“Create a note called grocery list with milk and eggs”",
    kind: "Create note",
  },
  {
    description: "Switches the recording sounds.",
    example: "“Change the sound theme”",
    kind: "Sound theme",
  },
] as const;

const VoiceCommandsAction = ({
  enabled,
  supported,
}: {
  enabled: boolean;
  supported: boolean;
}) => {
  const isUpdating = useIsSettingUpdating("voice_commands");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const openPage = useNavigationStore((s) => s.openPage);
  if (!supported) {
    return (
      <Button
        onClick={() => openPage("selection", "model")}
        size="sm"
        variant="surface"
      >
        Choose model
      </Button>
    );
  }
  return (
    <Switch
      aria-label="Voice commands"
      checked={enabled}
      disabled={isUpdating}
      onCheckedChange={(value) => updateSetting("voice_commands", value)}
    />
  );
};

const SpeakRepliesRow = ({ commandsEnabled }: { commandsEnabled: boolean }) => {
  const speakReplies = useSetting("tts_enabled") ?? false;
  const isUpdating = useIsSettingUpdating("tts_enabled");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  return (
    <InfoRow
      description="Echo says out loud what a command did."
      disabled={!commandsEnabled}
      title="Speak replies"
    >
      <Switch
        aria-label="Speak replies"
        checked={speakReplies}
        disabled={isUpdating || !commandsEnabled}
        onCheckedChange={(value) => updateSetting("tts_enabled", value)}
      />
    </InfoRow>
  );
};

/** `requiredModel` names the models that can run commands when the chosen one can't; omit it when the chosen model can. */
export const VoiceCommandsSettings = ({
  requiredModel,
}: {
  requiredModel?: string;
}) => {
  const supported = requiredModel === undefined;
  const commandsEnabled = (useSetting("voice_commands") ?? true) && supported;
  return (
    <div className="flex flex-col gap-3">
      <SettingsSection
        action={
          <VoiceCommandsAction
            enabled={commandsEnabled}
            supported={supported}
          />
        }
        description={
          supported
            ? "When no text field has focus, what you say runs as a command."
            : `Voice commands need ${requiredModel}. Choose it in Model.`
        }
        title="Voice commands"
      />
      <InfoList label="Voice command examples">
        {VOICE_COMMANDS.map(({ description, example, kind }) => (
          <InfoRow
            description={description}
            disabled={!commandsEnabled}
            key={kind}
            title={example}
          >
            <RowTag>{kind}</RowTag>
          </InfoRow>
        ))}
        <SpeakRepliesRow commandsEnabled={commandsEnabled} />
      </InfoList>
    </div>
  );
};
