import { Switch } from "@ctrl-ui/react/ui/switch";
import { SettingRow } from "@/features/settings/setting-row";
import { thisDevice } from "@/lib/os";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";
export const AlwaysOnMicrophone = () => {
  const alwaysOnMode = useSetting("always_on_microphone");
  const updating = useIsSettingUpdating("always_on_microphone");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  return (
    <SettingRow
      description={`Recording starts with no delay; ${thisDevice()} may stay awake.`}
      title="Keep it ready"
    >
      <Switch
        checked={alwaysOnMode === true}
        disabled={updating || alwaysOnMode === undefined}
        onCheckedChange={(enabled) =>
          updateSetting("always_on_microphone", enabled)
        }
      />
    </SettingRow>
  );
};
