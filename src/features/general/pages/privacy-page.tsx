import { HistoryLimit } from "@/components/settings/history-limit";
import { KeyboardTrackingSettings } from "@/components/settings/keyboard-tracking/keyboard-tracking-settings";
import { RecordingRetentionPeriodSelector } from "@/components/settings/recording-retention-period";
import { RevealFolderButton } from "@/features/general/controls/reveal-folder-button";
import { useFolderPath } from "@/features/general/controls/use-folder-path";
import {
  abbreviateHomePath,
  childPath,
} from "@/features/general/lib/display-path";
import { thisDevice } from "@/features/general/lib/platform-words";
import { SettingRow } from "@/features/settings/setting-row";
import { SettingsSection } from "@/features/settings/settings-section";
import { useSetting } from "@/stores/settings-store";

const RecordingsFolder = () => {
  const appFolder = useFolderPath("get_app_dir_path");
  return (
    <SettingRow
      description={
        appFolder.status === "ready"
          ? abbreviateHomePath(childPath(appFolder.path, "recordings"))
          : "Where Echo keeps the audio of each entry."
      }
      title="Recordings folder"
    >
      <RevealFolderButton command="open_recordings_folder" />
    </SettingRow>
  );
};

export function PrivacyPage() {
  const keepsBySize =
    (useSetting("recording_retention_period") || "preserve_limit") ===
    "preserve_limit";
  return (
    <>
      <KeyboardTrackingSettings />
      <SettingsSection
        description={`Everything stays on ${thisDevice()}.`}
        title="History and audio"
      >
        <RecordingRetentionPeriodSelector />
        {keepsBySize ? <HistoryLimit /> : null}
        <RecordingsFolder />
      </SettingsSection>
    </>
  );
}
