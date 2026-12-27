import { Switch } from "@ctrl-ui/react/ui/switch";
import { SettingRow } from "@/features/settings/setting-row";
import {
  MISSING_ABILITY,
  useSystemAbilities,
} from "@/hooks/use-system-abilities";
import {
  useIsSettingUpdating,
  useSettingOrDefault,
  useSettingsStore,
} from "@/stores/settings-store";

export const DoubleShiftCaptureSetting = () => {
  const enabled = useSettingOrDefault("double_shift_capture_enabled");
  const updating = useIsSettingUpdating("double_shift_capture_enabled");
  const updateSetting = useSettingsStore((state) => state.updateSetting);
  const { canSaveWithDoubleShift } = useSystemAbilities();
  return (
    <SettingRow
      description={
        canSaveWithDoubleShift
          ? undefined
          : MISSING_ABILITY.canSaveWithDoubleShift
      }
      disabled={!canSaveWithDoubleShift}
      title="Save selection with Shift twice"
    >
      <Switch
        checked={enabled && canSaveWithDoubleShift}
        disabled={updating || !canSaveWithDoubleShift}
        onCheckedChange={(value) =>
          updateSetting("double_shift_capture_enabled", value)
        }
      />
    </SettingRow>
  );
};
