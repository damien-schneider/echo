import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ctrl-ui/react/ui/select";
import { SettingRow } from "@/features/settings/setting-row";
import { useSetting, useSettingsStore } from "@/stores/settings-store";

const PAUSE_OPTIONS = [
  { label: "After 2 seconds", value: "2" },
  { label: "After 5 seconds", value: "5" },
  { label: "After 10 seconds", value: "10" },
  { label: "Never", value: "0" },
] as const;

export const InputTrackingIdleTimeout = () => {
  const timeout = useSetting("input_tracking_idle_timeout");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const value = timeout ? String(timeout) : "0";
  return (
    <SettingRow
      description="Otherwise Echo saves when you switch apps or click."
      title="Save after a pause"
    >
      <Select
        items={PAUSE_OPTIONS}
        onValueChange={(next: string) =>
          updateSetting(
            "input_tracking_idle_timeout",
            next === "0" ? null : Number(next)
          )
        }
        value={value}
      >
        <SelectTrigger aria-label="Save after a pause">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PAUSE_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </SettingRow>
  );
};
