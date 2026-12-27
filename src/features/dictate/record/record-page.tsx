import { AlwaysOnMicrophone } from "@/components/settings/always-on-microphone";
import { ClamshellMicrophoneSelector } from "@/components/settings/clamshell-microphone-selector";
import { EchoShortcut } from "@/components/settings/echo-shortcut";
import { MicrophoneSelector } from "@/components/settings/microphone-selector";
import { PushToTalk } from "@/components/settings/push-to-talk";
import { LastDictationStrip } from "@/features/dictate/last-dictation/last-dictation-strip";
import { SettingsSection } from "@/features/settings/settings-section";
import { useShortcutWorks } from "@/features/shortcuts/use-shortcut-names";

export function RecordPage() {
  const shortcutWorks = useShortcutWorks("transcribe");
  return (
    <>
      <LastDictationStrip />
      <SettingsSection
        description={
          shortcutWorks
            ? "Works in every app, even with this window closed."
            : undefined
        }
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
