import { Slider, type SliderProps } from "@ctrl-ui/react/ui/slider";
import { SettingRow } from "@/features/settings/setting-row";

interface SettingSliderProps extends SliderProps {
  description?: string;
  label: string;
}

export function SettingSlider({
  description,
  label,
  disabled,
  ...props
}: SettingSliderProps) {
  return (
    <SettingRow description={description} disabled={disabled} title={label}>
      <Slider
        className="w-48 max-w-full"
        disabled={disabled}
        label={label}
        {...props}
      />
    </SettingRow>
  );
}
