import { Switch } from "@ctrl-ui/react/ui/switch";
import { useSummaryModelName } from "@/features/meetings/settings/use-summary-model-name";
import { SettingRow } from "@/features/settings/setting-row";
import { thisDevice } from "@/lib/os";
import {
  useIsSettingUpdating,
  useSettingOrDefault,
  useSettingsStore,
} from "@/stores/settings-store";

export function CallAudioRow() {
  const enabled = useSettingOrDefault("meeting_system_audio_enabled");
  const updating = useIsSettingUpdating("meeting_system_audio_enabled");
  const updateSetting = useSettingsStore((state) => state.updateSetting);
  return (
    <SettingRow
      description={`What ${thisDevice()} plays, like the other side of a Zoom call. Those voices become Speaker 1, Speaker 2.`}
      title="Call audio"
    >
      <Switch
        aria-label="Call audio"
        checked={enabled}
        disabled={updating}
        onCheckedChange={(next) =>
          updateSetting("meeting_system_audio_enabled", next)
        }
      />
    </SettingRow>
  );
}

export function WriteSummaryRow() {
  const enabled = useSettingOrDefault("meeting_auto_summary");
  const updating = useIsSettingUpdating("meeting_auto_summary");
  const updateSetting = useSettingsStore((state) => state.updateSetting);
  const modelName = useSummaryModelName();
  return (
    <SettingRow
      description={
        modelName
          ? `${modelName} summarizes the meeting on ${thisDevice()}.`
          : `Summarizes the meeting on ${thisDevice()}.`
      }
      title="Write a summary"
    >
      <Switch
        aria-label="Write a summary"
        checked={enabled}
        disabled={updating}
        onCheckedChange={(next) => updateSetting("meeting_auto_summary", next)}
      />
    </SettingRow>
  );
}
