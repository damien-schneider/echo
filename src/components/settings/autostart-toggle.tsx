import { Switch } from "@ctrl-ui/react/ui/switch";
import { shortcutKeyLabels } from "@/features/general/lib/shortcut-keys";
import { SettingRow } from "@/features/settings/setting-row";
import { getNormalizedOsPlatform } from "@/lib/os";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

export const AutostartToggle = () => {
  const autostartEnabled = useSetting("autostart_enabled") ?? false;
  const updating = useIsSettingUpdating("autostart_enabled");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const dictateKeys = shortcutKeyLabels(
    useSetting("bindings")?.transcribe?.current_binding,
    getNormalizedOsPlatform()
  );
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
