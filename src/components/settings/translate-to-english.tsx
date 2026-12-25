import { Switch } from "@ctrl-ui/react/ui/switch";
import { SettingRow } from "@/features/settings/setting-row";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

/** Writes English whatever language you speak. */
export const TranslateToEnglish = () => {
  const translateToEnglish = useSetting("translate_to_english");
  const updating = useIsSettingUpdating("translate_to_english");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  return (
    <SettingRow title="Translate to English">
      <Switch
        checked={translateToEnglish === true}
        disabled={updating || translateToEnglish === undefined}
        onCheckedChange={(enabled) =>
          updateSetting("translate_to_english", enabled)
        }
      />
    </SettingRow>
  );
};
