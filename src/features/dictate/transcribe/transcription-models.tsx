import { Button } from "@ctrl-ui/react/ui/button";
import { ModelOption } from "@/components/model-selector/model-option";
import { DotIcon } from "@/components/ui/dot-icon";
import { DotProgress } from "@/components/ui/dot-progress";
import {
  type ModelOptionState,
  modelOptionState,
} from "@/features/dictate/transcribe/model-option-state";
import { useTranscriptionReadiness } from "@/features/meeting/use-transcription-readiness";
import type { TranscriptionProfileStatus } from "@/lib/types";
import { useModelStore } from "@/stores/model-store";

const KIND_SUFFIX: Partial<Record<ModelOptionState["kind"], string>> = {
  "in-use": " · In use",
  loading: " · Loading",
};

const OPTION_TEXT: Record<ModelOptionState["kind"], string | null> = {
  downloading: "Downloading…",
  "in-use": null,
  loading: null,
  missing: null,
  paused: "Download paused.",
  ready: null,
};

interface OptionProps {
  busy: boolean;
  onSelect: () => void;
  profile: TranscriptionProfileStatus;
  state: ModelOptionState;
}

const OptionAction = ({ busy, onSelect, profile, state }: OptionProps) => {
  if (state.kind !== "paused" && state.kind !== "missing") {
    return null;
  }
  return (
    <Button
      aria-label={`${state.kind === "paused" ? "Resume" : "Download"} ${profile.label}`}
      disabled={busy}
      onClick={onSelect}
      size="md"
      variant="surface"
    >
      <DotIcon name="download" />
      {state.kind === "paused" ? "Resume" : "Download"}
    </Button>
  );
};

const TranscriptionModelOption = (props: OptionProps) => {
  const { busy, onSelect, profile, state } = props;
  return (
    <ModelOption
      action={<OptionAction {...props} />}
      inUse={state.kind === "in-use" || state.kind === "loading"}
      label={`${profile.label}${KIND_SUFFIX[state.kind] ?? ""}`}
      name={profile.label}
      onSelect={state.kind === "ready" && !busy ? onSelect : undefined}
      progress={
        "percentage" in state ? (
          <DotProgress
            label={`${profile.label} model download`}
            value={state.percentage}
          />
        ) : null
      }
      spec={state.spec}
      tone={
        state.kind === "downloading" || state.kind === "paused"
          ? "status"
          : undefined
      }
    >
      {OPTION_TEXT[state.kind] ?? profile.description}
    </ModelOption>
  );
};

/** Small, Medium, Large: pick one, download or resume it. */
export function TranscriptionModels() {
  useTranscriptionReadiness();
  const profiles = useModelStore((state) => state.profiles);
  const progress = useModelStore((state) => state.downloadProgress);
  const loadingSize = useModelStore((state) => state.loadingSize);
  const modelStatus = useModelStore((state) => state.modelStatus);
  const error = useModelStore((state) => state.error);
  const selectProfile = useModelStore((state) => state.selectProfile);
  const busy = modelStatus === "loading" || modelStatus === "downloading";
  if (profiles.length === 0) {
    return (
      <p className="type-body px-6 text-e-fg-3" role="status">
        {error ?? "Loading models…"}
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-3.5">
      {profiles.map((profile) => (
        <TranscriptionModelOption
          busy={busy}
          key={profile.size}
          onSelect={() => selectProfile(profile.size).catch(() => undefined)}
          profile={profile}
          state={modelOptionState({
            isLoading: loadingSize === profile.size,
            profile,
            progress: progress.get(profile.size),
          })}
        />
      ))}
      {error ? (
        <p className="type-row-desc px-6 text-e-rec-text" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
