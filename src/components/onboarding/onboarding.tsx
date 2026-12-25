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
        <h1 className="flex shrink-0 justify-center" data-tauri-drag-region>
          <EchoLogo data-tauri-drag-region variant="full" width={120} />
        </h1>
        <div className="mx-auto w-full max-w-[640px]">
          <TranscriptionModels
            description={`It writes what you say, on ${thisDevice()}. You can switch later in Dictate\u00a0›\u00a0Transcribe.`}
            title="Choose a transcription model"
          />
        </div>
      </div>
    </div>
  );
}
