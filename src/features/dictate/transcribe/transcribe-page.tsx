import { LanguageSelector } from "@/components/settings/language-selector";
import { TranslateToEnglish } from "@/components/settings/translate-to-english";
import { TranscriptionModels } from "@/features/models/transcription-models";
import { SettingsSection } from "@/features/settings/settings-section";
import { thisDevice } from "@/lib/os";

export function TranscribePage() {
  return (
    <>
      <TranscriptionModels
        description={`Turns your voice into text, on ${thisDevice()}.`}
        title="Transcription model"
      />
      <SettingsSection title="Language">
        <LanguageSelector />
        <TranslateToEnglish />
      </SettingsSection>
    </>
  );
}
