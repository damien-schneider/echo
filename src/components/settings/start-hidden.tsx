import { Switch } from "@ctrl-ui/react/ui/switch";
import { trayName } from "@/features/general/lib/platform-words";
import { SettingRow } from "@/features/settings/setting-row";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

/** Positive wording of the stored start_hidden flag. */
export const OpenWindowAtLaunch = () => {
  const startHidden = useSetting("start_hidden") ?? false;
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
