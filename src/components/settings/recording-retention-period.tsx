import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ctrl-ui/react/ui/select";
import { SettingRow } from "@/features/settings/setting-row";
import type { RecordingRetentionPeriod } from "@/lib/types";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

const RETENTION_OPTIONS = [
  { label: "Never", value: "never" },
  { label: "Past the history size", value: "preserve_limit" },
  { label: "After 3 days", value: "days3" },
  { label: "After 2 weeks", value: "weeks2" },
  { label: "After 3 months", value: "months3" },
] as const satisfies readonly {
  label: string;
  value: RecordingRetentionPeriod;
}[];

export const RecordingRetentionPeriodSelector = () => {
  const retention =
    useSetting("recording_retention_period") || "preserve_limit";
  const updating = useIsSettingUpdating("recording_retention_period");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  return (
    <SettingRow
      description="The transcript and its audio go together."
      title="Delete entries"
    >
      <Select<RecordingRetentionPeriod>
        disabled={updating}
        items={RETENTION_OPTIONS}
        onValueChange={(period) =>
          updateSetting("recording_retention_period", period)
        }
        value={retention}
      >
        <SelectTrigger aria-label="Delete entries">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {RETENTION_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </SettingRow>
  );
};
