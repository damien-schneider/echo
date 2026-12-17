import type { ReactNode } from "react";
import { AppDataDirectory } from "@/components/settings/app-data-directory";
import { AudioFeedback } from "@/components/settings/audio-feedback";
import { AutostartToggle } from "@/components/settings/autostart-toggle";
import { DebugLoggingToggle } from "@/components/settings/debug/debug-logging-toggle";
import { LogDirectory } from "@/components/settings/debug/log-directory";
import { LogLevelSelector } from "@/components/settings/debug/log-level-selector";
import { HistoryLimit } from "@/components/settings/history-limit";
import { KeyboardTrackingSettings } from "@/components/settings/keyboard-tracking/keyboard-tracking-settings";
import { ModelsSettings } from "@/components/settings/models/models-settings";
import { MuteWhileRecording } from "@/components/settings/mute-while-recording";
import { OutputDeviceSelector } from "@/components/settings/output-device-selector";
import { RecordingRetentionPeriodSelector } from "@/components/settings/recording-retention-period";
import { ShowOverlay } from "@/components/settings/show-overlay";
import { SoundPicker } from "@/components/settings/sound-picker";
import { StartHidden } from "@/components/settings/start-hidden";
import { VolumeSlider } from "@/components/settings/volume-slider";
import { AppearanceSetting } from "@/features/general/appearance-setting";
import type { SubPageId } from "@/features/navigation/navigation";
import { useActivePage } from "@/features/navigation/navigation-store";
import { SettingsSection } from "@/features/settings/settings-section";
import { TabPage } from "@/features/shell/tab-page";
import { useSetting } from "@/stores/settings-store";

function SoundsPage() {
  const soundsOn = useSetting("audio_feedback") ?? false;
  return (
    <SettingsSection title="Sounds">
      <AudioFeedback />
      <SoundPicker
        description="Choose a sound theme for recording start and stop feedback"
        label="Sound theme"
      />
      <OutputDeviceSelector disabled={!soundsOn} />
      <VolumeSlider disabled={!soundsOn} />
      <MuteWhileRecording />
    </SettingsSection>
  );
}

const GENERAL_PAGES: Record<SubPageId<"general">, () => ReactNode> = {
  island: () => (
    <SettingsSection title="Island">
      <ShowOverlay />
    </SettingsSection>
  ),
  startup: () => (
    <SettingsSection title="Startup">
      <AutostartToggle />
      <StartHidden />
      <AppearanceSetting />
    </SettingsSection>
  ),
  sounds: () => <SoundsPage />,
  privacy: () => (
    <>
      <KeyboardTrackingSettings />
      <SettingsSection title="Retention">
        <HistoryLimit />
        <RecordingRetentionPeriodSelector />
      </SettingsSection>
    </>
  ),
  storage: () => <ModelsSettings />,
  advanced: () => (
    <SettingsSection title="Advanced">
      <DebugLoggingToggle />
      <LogLevelSelector />
      <LogDirectory />
      <AppDataDirectory />
    </SettingsSection>
  ),
};

export function GeneralTab() {
  const page = useActivePage("general");
  return <TabPage tab="general">{GENERAL_PAGES[page]()}</TabPage>;
}
