import { useEffect } from "react";
import EchoLogo from "@/components/icons/echo-logo";
import { TranscriptionModels } from "@/features/models/transcription-models";
import { thisDevice } from "@/lib/os";
import { profilesOf, useModelStore } from "@/stores/model-store";

interface OnboardingProps {
  onModelReady: () => void;
}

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
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div
        className="absolute inset-x-0 top-0 h-8 select-none"
        data-tauri-drag-region
      />
      {/* Centred in the window; scrolls from the top once the window is too short for it. */}
      <div className="flex min-h-full flex-col justify-center gap-10 px-6 pt-14 pb-12">
        <header
          className="flex shrink-0 flex-col items-center gap-4"
          data-tauri-drag-region
        >
          <EchoLogo data-tauri-drag-region variant="full" width={120} />
          <div className="flex flex-col items-center gap-1.5 text-center">
            <h1 className="type-section-title text-e-fg-1">
              Choose a transcription model
            </h1>
            <p className="type-page-subtitle max-w-md text-balance text-e-fg-3">
              {`It writes what you say, on ${thisDevice()}. You can switch later in Dictate\u00a0›\u00a0Transcribe.`}
            </p>
          </div>
        </header>
        <div className="mx-auto w-full max-w-[640px]">
          <TranscriptionModels />
        </div>
      </div>
    </div>
  );
}
