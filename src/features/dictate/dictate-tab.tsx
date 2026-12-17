import type { ReactNode } from "react";
import { AlwaysOnMicrophone } from "@/components/settings/always-on-microphone";
import { ClamshellMicrophoneSelector } from "@/components/settings/clamshell-microphone-selector";
import { CleanupSettings } from "@/components/settings/cleanup/cleanup-settings";
import { ClipboardHandlingSetting } from "@/components/settings/clipboard-handling";
import { CustomWords } from "@/components/settings/custom-words";
import { WordCorrectionThreshold } from "@/components/settings/debug/word-correction-threshold";
import { EchoShortcut } from "@/components/settings/echo-shortcut";
import { LanguageSelector } from "@/components/settings/language-selector";
import { MicrophoneSelector } from "@/components/settings/microphone-selector";
import { PasteMethodSetting } from "@/components/settings/paste-method";
import { PushToTalk } from "@/components/settings/push-to-talk";
import { TranslateToEnglish } from "@/components/settings/translate-to-english";
import type { SubPageId } from "@/features/navigation/navigation";
import { useActivePage } from "@/features/navigation/navigation-store";
import { SettingsSection } from "@/features/settings/settings-section";
import { TabPage } from "@/features/shell/tab-page";

const DICTATE_PAGES: Record<SubPageId<"dictate">, () => ReactNode> = {
  record: () => (
    <>
      <SettingsSection title="Shortcut">
        <EchoShortcut />
        <PushToTalk />
      </SettingsSection>
      <SettingsSection title="Microphone">
        <MicrophoneSelector />
        <ClamshellMicrophoneSelector />
        <AlwaysOnMicrophone />
      </SettingsSection>
    </>
  ),
  transcribe: () => (
    <SettingsSection title="Language">
      <LanguageSelector />
      <TranslateToEnglish />
    </SettingsSection>
  ),
  "fix-words": () => (
    <SettingsSection title="Custom words">
      <CustomWords />
      <WordCorrectionThreshold />
    </SettingsSection>
  ),
  "clean-up": () => <CleanupSettings />,
  paste: () => (
    <SettingsSection title="Paste">
      <PasteMethodSetting />
      <ClipboardHandlingSetting />
    </SettingsSection>
  ),
};

export function DictateTab() {
  const page = useActivePage("dictate");
  return <TabPage tab="dictate">{DICTATE_PAGES[page]()}</TabPage>;
}
