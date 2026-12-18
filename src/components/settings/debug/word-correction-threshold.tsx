import { ReadoutSlider } from "@/features/general/controls/readout-slider";
import { useSettingOrDefault, useSettingsStore } from "@/stores/settings-store";

export const WordCorrectionThreshold = () => {
  const threshold = useSettingOrDefault("word_correction_threshold");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  return (
    <ReadoutSlider
      description="Higher changes more heard words into your words. Lower leaves more as heard."
      formatValue={(value) => value.toFixed(2)}
      max={1}
      min={0}
      onValueChange={(value) =>
        updateSetting("word_correction_threshold", value)
      }
      step={0.01}
      title="Correction strength"
      value={threshold}
    />
  );
};
