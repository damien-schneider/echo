import { Switch } from "@ctrl-ui/react/ui/switch";
import { SettingRow } from "@/features/settings/setting-row";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

export const DebugLoggingToggle = () => {
  const enabled = useSetting("debug_logging_enabled") ?? false;
  const updating = useIsSettingUpdating("debug_logging_enabled");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  return (
    <SettingRow
      description="Increase backend log verbosity to help diagnose issues. Logs remain local but may include sensitive snippets."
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
