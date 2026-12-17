import { Switch } from "@ctrl-ui/react/ui/switch";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

/** Section switch for the start and stop sounds. */
export const RecordingSoundsSwitch = () => {
  const audioFeedbackEnabled = useSetting("audio_feedback");
  const updating = useIsSettingUpdating("audio_feedback");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  return (
    <Switch
      aria-label="Recording sounds"
      checked={audioFeedbackEnabled === true}
      disabled={updating || audioFeedbackEnabled === undefined}
      onCheckedChange={(enabled) => updateSetting("audio_feedback", enabled)}
    />
  );
};
