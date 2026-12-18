import { Switch } from "@ctrl-ui/react/ui/switch";
import {
  useIsSettingUpdating,
  useSettingOrDefault,
  useSettingsStore,
} from "@/stores/settings-store";

/** Section switch for saving what you type next to what you say. */
export const TypedTextSwitch = () => {
  const inputTrackingEnabled = useSettingOrDefault("input_tracking_enabled");
  const updating = useIsSettingUpdating("input_tracking_enabled");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  return (
    <Switch
      aria-label="Typed text"
      checked={inputTrackingEnabled}
      disabled={updating}
      onCheckedChange={(enabled) =>
        updateSetting("input_tracking_enabled", enabled)
      }
    />
  );
};
