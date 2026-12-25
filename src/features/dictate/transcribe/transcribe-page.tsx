import { LanguageSelector } from "@/components/settings/language-selector";
import { TranslateToEnglish } from "@/components/settings/translate-to-english";
import { TranscriptionModels } from "@/features/dictate/transcribe/transcription-models";
import { SettingsSection } from "@/features/settings/settings-section";

export function TranscribePage() {
  return (
    <>
      <TranscriptionModels />
      <SettingsSection title="Language">
        <LanguageSelector />
        <TranslateToEnglish />
      </SettingsSection>
    </>
  );
}
