import { ReadoutSlider } from "@/features/general/controls/readout-slider";
import { useSettingOrDefault, useSettingsStore } from "@/stores/settings-store";

export const VolumeSlider = ({ disabled = false }: { disabled?: boolean }) => {
  const volume = useSettingOrDefault("audio_feedback_volume");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  return (
    <ReadoutSlider
      disabled={disabled}
      formatValue={(value) => `${Math.round(value * 100)}%`}
      max={1}
      min={0}
      onValueChange={(value) => updateSetting("audio_feedback_volume", value)}
      step={0.1}
      title="Volume"
      value={volume}
    />
  );
};
