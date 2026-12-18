import { Switch } from "@ctrl-ui/react/ui/switch";
import { SettingRow } from "@/features/settings/setting-row";
import {
  useIsSettingUpdating,
  useSettingOrDefault,
  useSettingsStore,
} from "@/stores/settings-store";

/** "Shift twice saves the selection" switch; captures land in History › Captures. */
export const DoubleShiftCaptureSetting = () => {
  const enabled = useSettingOrDefault("double_shift_capture_enabled");
  const updating = useIsSettingUpdating("double_shift_capture_enabled");
  const updateSetting = useSettingsStore((state) => state.updateSetting);
  return (
    <SettingRow
      description="Select text in any app, then tap Shift twice to keep it in History."
      title="Save selection with Shift twice"
    >
      <Switch
        checked={enabled}
        disabled={updating}
        onCheckedChange={(value) =>
          updateSetting("double_shift_capture_enabled", value)
        }
      />
    </SettingRow>
  );
};
