import { Switch } from "@ctrl-ui/react/ui/switch";
import { useId } from "react";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

/** Inline "Translate to English" switch for the Transcribe settings line. */
export const TranslateToEnglish = () => {
  const id = useId();
  const translateToEnglish = useSetting("translate_to_english");
  const updating = useIsSettingUpdating("translate_to_english");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  return (
    <div className="flex items-center gap-3">
      <label className="text-[13px] text-e-fg-3" htmlFor={id}>
        Translate to English
      </label>
      <Switch
        checked={translateToEnglish === true}
        disabled={updating || translateToEnglish === undefined}
        id={id}
        onCheckedChange={(enabled) =>
          updateSetting("translate_to_english", enabled)
        }
      />
    </div>
  );
};
