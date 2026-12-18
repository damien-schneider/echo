import { useEffect } from "react";
import EchoLogo from "@/components/icons/echo-logo";
import { TranscriptionModels } from "@/features/models/transcription-models";
import { thisDevice } from "@/lib/os";
import { profilesOf, useModelStore } from "@/stores/model-store";

interface OnboardingProps {
  onModelReady: () => void;
}

/** First run: pick and download the model that writes what you say. */
export function Onboarding({ onModelReady }: OnboardingProps) {
  const hasUsableModel = useModelStore((state) =>
    profilesOf(state).some(
      (profile) => profile.is_active && profile.is_downloaded
    )
  );
  useEffect(() => {
    if (hasUsableModel) {
      onModelReady();
    }
  }, [hasUsableModel, onModelReady]);
  return (
    <div className="flex flex-col gap-10 overflow-y-auto pt-8 pb-12">
      <div className="h-8 w-full shrink-0 select-none" data-tauri-drag-region />
      <header
        className="flex shrink-0 flex-col items-center gap-4 px-6"
        data-tauri-drag-region
      >
        <EchoLogo data-tauri-drag-region variant="full" width={120} />
        <div className="flex flex-col items-center gap-1.5 text-center">
          <h1 className="type-section-title text-e-fg-1">
            Choose a transcription model
          </h1>
          <p className="type-page-subtitle max-w-md text-e-fg-3">
            {`It writes what you say, on ${thisDevice()}. You can switch later in Dictate › Transcribe.`}
          </p>
        </div>
      </header>
      <div className="mx-auto w-full max-w-[640px]">
        <TranscriptionModels />
      </div>
    </div>
  );
}
