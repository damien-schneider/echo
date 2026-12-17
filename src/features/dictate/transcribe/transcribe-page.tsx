import { LanguageSelector } from "@/components/settings/language-selector";
import { TranslateToEnglish } from "@/components/settings/translate-to-english";
import { StagePanel } from "@/features/dictate/stage-panel";
import { TranscriptionModels } from "@/features/dictate/transcribe/transcription-models";

export function TranscribePage() {
  return (
    <StagePanel spacing="loose">
      <TranscriptionModels />
      <div className="flex flex-wrap items-center justify-between gap-4 px-6">
        <LanguageSelector />
        <TranslateToEnglish />
      </div>
    </StagePanel>
  );
}
