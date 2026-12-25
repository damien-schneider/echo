import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@/components/ui/dot-icon";
import { DotProgress } from "@/components/ui/dot-progress";
import {
  type ModelOptionState,
  modelOptionState,
} from "@/features/dictate/transcribe/model-option-state";
import { useTranscriptionReadiness } from "@/features/meeting/use-transcription-readiness";
import { ChoiceList, ChoiceRow } from "@/features/settings/choice-list";
import { thisDevice } from "@/lib/os";
import type {
  TranscriptionModelSize,
  TranscriptionProfileStatus,
} from "@/lib/types";
import { useModelStore } from "@/stores/model-store";

const OPTION_TEXT: Record<ModelOptionState["kind"], string | null> = {
  downloading: "Downloading…",
  "in-use": null,
  loading: "Loading…",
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

const TranscriptionModelRow = (props: OptionProps) => {
  const { busy, profile, state } = props;
  const progressText = OPTION_TEXT[state.kind];
  return (
    <ChoiceRow
      action={<OptionAction {...props} />}
      description={progressText ?? profile.description}
      detail={state.spec}
      disabled={busy || !profile.is_downloaded}
      progress={
        "percentage" in state ? (
          <DotProgress
            label={`${profile.label} model download`}
            value={state.percentage}
          />
        ) : null
      }
      title={profile.label}
      tone={progressText ? "status" : undefined}
      value={profile.size}
    />
  );
};

const downloadedActiveSize = (
  profiles: readonly TranscriptionProfileStatus[]
) =>
  profiles.find((profile) => profile.is_active && profile.is_downloaded)
    ?.size ?? null;

const NoModels = ({ error }: { error: string | null }) => {
  const loadProfiles = useModelStore((state) => state.loadProfiles);
  return (
    <div className="flex items-center justify-between gap-3 px-6">
      <p
        className="type-body text-e-fg-3"
        role={error === null ? "status" : "alert"}
      >
        {error ?? "Loading models…"}
      </p>
      {error === null ? null : (
        <Button onClick={loadProfiles} size="md" variant="surface">
          <DotIcon name="redo" />
          Try again
        </Button>
      )}
    </div>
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
    return <NoModels error={error} />;
  }
  const select = (size: TranscriptionModelSize) =>
    selectProfile(size).catch(() => undefined);
  return (
    <div className="flex flex-col gap-3">
      <ChoiceList
        description={`Turns your voice into text, on ${thisDevice()}.`}
        onValueChange={select}
        title="Transcription model"
        value={loadingSize ?? downloadedActiveSize(profiles)}
      >
        {profiles.map((profile) => (
          <TranscriptionModelRow
            busy={busy}
            key={profile.size}
            onSelect={() => select(profile.size)}
            profile={profile}
            state={modelOptionState({
              isLoading: loadingSize === profile.size,
              profile,
              progress: progress.get(profile.size),
            })}
          />
        ))}
      </ChoiceList>
      {error ? (
        <p className="type-row-desc px-6 text-e-rec-text" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
