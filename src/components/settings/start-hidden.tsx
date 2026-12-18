import { Switch } from "@ctrl-ui/react/ui/switch";
import { SettingRow } from "@/features/settings/setting-row";
import { trayName } from "@/lib/os";
import {
  useIsSettingUpdating,
  useSettingOrDefault,
  useSettingsStore,
} from "@/stores/settings-store";

/** Positive wording of the stored start_hidden flag. */
export const OpenWindowAtLaunch = () => {
  const startHidden = useSettingOrDefault("start_hidden");
  const updating = useIsSettingUpdating("start_hidden");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  return (
    <SettingRow
      description={`Off keeps Echo in ${trayName()} until you need it.`}
      title="Open the window at launch"
    >
      <Switch
        checked={!startHidden}
        disabled={updating}
        onCheckedChange={(opens) => updateSetting("start_hidden", !opens)}
      />
    </SettingRow>
  );
};
