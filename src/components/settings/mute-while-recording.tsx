import { Switch } from "@ctrl-ui/react/ui/switch";
import { SettingRow } from "@/features/settings/setting-row";
import {
  useIsSettingUpdating,
  useSettingOrDefault,
  useSettingsStore,
} from "@/stores/settings-store";

export const MuteWhileRecording = () => {
  const muteEnabled = useSettingOrDefault("mute_while_recording");
  const updating = useIsSettingUpdating("mute_while_recording");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  return (
    <SettingRow
      description="Silences music and videos while you speak, then brings the sound back."
      title="Mute other audio"
    >
      <Switch
        checked={muteEnabled}
        disabled={updating}
        onCheckedChange={(enabled) =>
          updateSetting("mute_while_recording", enabled)
        }
      />
    </SettingRow>
  );
};
