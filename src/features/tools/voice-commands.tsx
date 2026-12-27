import { Switch } from "@ctrl-ui/react/ui/switch";
import { SettingRow } from "@/features/settings/setting-row";
import { SettingsSection } from "@/features/settings/settings-section";
import {
  useIsSettingUpdating,
  useSettingOrDefault,
  useSettingsStore,
} from "@/stores/settings-store";

const VoiceSwitch = ({
  disabled,
  label,
  setting,
}: {
  disabled: boolean;
  label: string;
  setting: "tts_enabled" | "voice_commands";
}) => {
  const isOn = useSettingOrDefault(setting);
  const isUpdating = useIsSettingUpdating(setting);
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  return (
    <Switch
      aria-label={label}
      checked={isOn && !disabled}
      disabled={disabled || isUpdating}
      onCheckedChange={(value) => updateSetting(setting, value)}
    />
  );
};

export const VoiceCommands = ({ disabled }: { disabled: boolean }) => {
  const isOn = useSettingOrDefault("voice_commands") && !disabled;
  return (
    <SettingsSection title="By voice">
      <SettingRow
        description="When no text field has focus, what you say runs as a command."
        disabled={disabled}
        title="Voice commands"
      >
        <VoiceSwitch
          disabled={disabled}
          label="Voice commands"
          setting="voice_commands"
        />
      </SettingRow>
      <SettingRow disabled={!isOn} title="Speak replies">
        <VoiceSwitch
          disabled={!isOn}
          label="Speak replies"
          setting="tts_enabled"
        />
      </SettingRow>
    </SettingsSection>
  );
};
