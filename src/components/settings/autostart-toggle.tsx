import { Switch } from "@ctrl-ui/react/ui/switch";
import { SettingRow } from "@/features/settings/setting-row";
import { useDictateKeys } from "@/features/shortcuts/use-dictate-keys";
import {
  useIsSettingUpdating,
  useSettingOrDefault,
  useSettingsStore,
} from "@/stores/settings-store";

export const AutostartToggle = () => {
  const autostartEnabled = useSettingOrDefault("autostart_enabled");
  const updating = useIsSettingUpdating("autostart_enabled");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const dictateKeys = useDictateKeys();
  return (
    <SettingRow
      description={
        dictateKeys.length > 0
          ? `Echo is ready the first time you press ${dictateKeys.join(" ")}.`
          : "Echo is ready the first time you dictate."
      }
      title="Launch at login"
    >
      <Switch
        checked={autostartEnabled}
        disabled={updating}
        onCheckedChange={(enabled) =>
          updateSetting("autostart_enabled", enabled)
        }
      />
    </SettingRow>
  );
};
