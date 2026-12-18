import { Switch } from "@ctrl-ui/react/ui/switch";
import { SettingRow } from "@/features/settings/setting-row";
import {
  useIsSettingUpdating,
  useSettingOrDefault,
  useSettingsStore,
} from "@/stores/settings-store";

export const DebugLoggingToggle = () => {
  const enabled = useSettingOrDefault("debug_logging_enabled");
  const updating = useIsSettingUpdating("debug_logging_enabled");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  return (
    <SettingRow
      description="Writes every step to the log file."
      title="Debug logging"
    >
      <Switch
        checked={enabled}
        disabled={updating}
        onCheckedChange={(value) =>
          updateSetting("debug_logging_enabled", value)
        }
      />
    </SettingRow>
  );
};
