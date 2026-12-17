import { Switch } from "@ctrl-ui/react/ui/switch";
import type React from "react";
import { SettingRow } from "@/features/settings/setting-row";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";
export const AudioFeedback: React.FC = () => {
  const audioFeedbackEnabled = useSetting("audio_feedback");
  const updating = useIsSettingUpdating("audio_feedback");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  return (
    <SettingRow
      description="Play a sound when recording starts and stops."
      title="Recording sounds"
    >
      <Switch
        checked={audioFeedbackEnabled === true}
        disabled={updating || audioFeedbackEnabled === undefined}
        onCheckedChange={(enabled) => updateSetting("audio_feedback", enabled)}
      />
    </SettingRow>
  );
};
