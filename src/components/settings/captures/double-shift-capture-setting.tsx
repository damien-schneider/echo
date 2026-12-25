import { Switch } from "@ctrl-ui/react/ui/switch";
import { SettingRow } from "@/features/settings/setting-row";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

/** "Shift twice saves the selection" switch; captures land in History › Captures. */
export const DoubleShiftCaptureSetting = () => {
  const enabled = useSetting("double_shift_capture_enabled") ?? true;
  const updating = useIsSettingUpdating("double_shift_capture_enabled");
  const updateSetting = useSettingsStore((state) => state.updateSetting);
  return (
    <SettingRow title="Save selection with double Shift">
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
