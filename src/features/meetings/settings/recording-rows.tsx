import { Switch } from "@ctrl-ui/react/ui/switch";
import { useSummaryModelName } from "@/features/meetings/settings/use-summary-model-name";
import { thisDevice } from "@/features/meetings/shared/this-device";
import { SettingRow } from "@/features/settings/setting-row";
import {
  useIsSettingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

export const CallAudioRow = () => {
  const enabled = useSetting("meeting_system_audio_enabled") ?? false;
  const updating = useIsSettingUpdating("meeting_system_audio_enabled");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  return (
    <SettingRow
      description="What your Mac plays, like the other side of a Zoom call. Those voices become Speaker 1, Speaker 2."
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
};

export const WriteSummaryRow = () => {
  const enabled = useSetting("meeting_auto_summary") ?? false;
  const updating = useIsSettingUpdating("meeting_auto_summary");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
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
};
