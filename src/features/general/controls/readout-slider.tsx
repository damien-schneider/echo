import { Slider } from "@ctrl-ui/react/ui/slider";
import { SettingRow } from "@/features/settings/setting-row";

interface ReadoutSliderProps {
  description?: string;
  disabled?: boolean;
  formatValue: (value: number) => string;
  max: number;
  min: number;
  onValueChange: (value: number) => void;
  step: number;
  title: string;
  value: number;
}

/** Setting row with a 180px slider and its value in mono on the right ("70%", "0.18"). */
export function ReadoutSlider({
  title,
  description,
  disabled = false,
  formatValue,
  value,
  ...slider
}: ReadoutSliderProps) {
  return (
    <SettingRow description={description} disabled={disabled} title={title}>
      <div className="flex h-8 items-center gap-3.5">
        <Slider
          aria-label={title}
          className="w-[180px]"
          disabled={disabled}
          formatValue={formatValue}
          showValue={false}
          value={value}
          {...slider}
        />
        <span className="type-mono w-9 text-right font-medium text-e-fg-2">
          {formatValue(value)}
        </span>
      </div>
    </SettingRow>
  );
}
