import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ctrl-ui/react/ui/select";
import { SettingRow } from "@/features/settings/setting-row";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

// Values are tauri-plugin-log's LogLevel numbers, the ones Rust stores and reads back.
const LOG_LEVEL_OPTIONS = [
  { label: "Error", value: "5" },
  { label: "Warn", value: "4" },
  { label: "Info", value: "3" },
  { label: "Debug", value: "2" },
  { label: "Trace", value: "1" },
] as const;

export const LogLevelSelector = () => {
  const logLevel = useSetting("log_level");
  const isUpdating = useIsSettingUpdating("log_level");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  const currentLevel = logLevel ?? 3;
  const selectLevel = (value: string) => {
    const level = Number.parseInt(value, 10);
    if (!Number.isNaN(level) && level !== currentLevel) {
      updateSetting("log_level", level);
    }
  };
  return (
    <SettingRow title="Log level">
      <Select
        disabled={isUpdating}
        items={LOG_LEVEL_OPTIONS}
        onValueChange={selectLevel}
        value={String(currentLevel)}
      >
        <SelectTrigger aria-label="Log level">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {LOG_LEVEL_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </SettingRow>
  );
};
