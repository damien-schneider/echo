import { AlwaysOnMicrophone } from "@/components/settings/always-on-microphone";
import { ClamshellMicrophoneSelector } from "@/components/settings/clamshell-microphone-selector";
import { EchoShortcut } from "@/components/settings/echo-shortcut";
import { MicrophoneSelector } from "@/components/settings/microphone-selector";
import { PushToTalk } from "@/components/settings/push-to-talk";
import { CaptureFacts } from "@/features/dictate/record/capture-facts";
import { StagePanel } from "@/features/dictate/stage-panel";
import { SettingsSection } from "@/features/settings/settings-section";

export function RecordPage() {
  return (
    <>
      <StagePanel spacing="tight">
        <CaptureFacts />
      </StagePanel>
      <SettingsSection
        description="Works in every app, even with this window closed."
        title="Shortcut"
      >
        <EchoShortcut
          bindingId="transcribe"
          subject="Dictate shortcut"
          title="Start and stop"
        />
        <PushToTalk />
      </SettingsSection>
      <SettingsSection title="Microphone">
        <MicrophoneSelector
          description="The dots follow your voice."
          showLevel
          title="Main"
        />
        <ClamshellMicrophoneSelector />
        <AlwaysOnMicrophone />
      </SettingsSection>
    </>
  );
}
