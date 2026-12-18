import { MicrophoneSelector } from "@/components/settings/microphone-selector";
import { MeetingModelSettings } from "@/features/meetings/settings/meeting-model-settings";
import {
  CallAudioRow,
  WriteSummaryRow,
} from "@/features/meetings/settings/recording-rows";
import { SettingsSection } from "@/features/settings/settings-section";

export function MeetingSettingsPage() {
  return (
    <>
      <SettingsSection
        description="Each source gets its own lane, so Echo knows which voice is yours."
        title="What Echo records"
      >
        <MicrophoneSelector
          description="Your voice. It shows as You in the transcript."
          showLevel
        />
        <CallAudioRow />
      </SettingsSection>
      <SettingsSection title="When it ends">
        <WriteSummaryRow />
      </SettingsSection>
      <MeetingModelSettings />
    </>
  );
}
