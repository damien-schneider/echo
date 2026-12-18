import { DotProgress } from "@/components/ui/dot-progress";
import { CouldntLoad } from "@/features/load-states/couldnt-load";
import { InlineError } from "@/features/load-states/inline-error";
import { ModelAction, ModelOption } from "@/features/models/model-option";
import {
  type TranscriptionModelState,
  transcriptionModelState,
} from "@/features/models/transcription-model-state";
import {
  TranscriptionModelSizeSchema,
  type TranscriptionProfileStatus,
} from "@/lib/types";
import { retryProfiles, useModelStore } from "@/stores/model-store";

const KIND_SUFFIX: Partial<Record<TranscriptionModelState["kind"], string>> = {
  "in-use": " · In use",
  loading: " · Loading",
};

const OPTION_TEXT: Record<TranscriptionModelState["kind"], string | null> = {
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
  state: TranscriptionModelState;
}

/** Plain call, not a component: the option fades only when there is no button. */
const optionAction = ({ busy, onSelect, profile, state }: OptionProps) => {
  if (state.kind !== "paused" && state.kind !== "missing") {
    return null;
  }
  return (
    <ModelAction
      disabled={busy}
      kind={state.kind === "paused" ? "resume" : "download"}
      name={profile.label}
      onClick={onSelect}
    />
  );
};

const TranscriptionModelOption = (props: OptionProps) => {
  const { busy, onSelect, profile, state } = props;
  return (
    <ModelOption
      action={optionAction(props)}
      inUse={state.kind === "in-use" || state.kind === "loading"}
      label={`${profile.label}${KIND_SUFFIX[state.kind] ?? ""}`}
      name={profile.label}
      onSelect={state.kind === "ready" && !busy ? onSelect : undefined}
      progress={
        state.kind === "downloading" ? (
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

// Same rows as the loaded list, so nothing moves when the models arrive.
const LoadingProfiles = () => (
  <div aria-busy="true" className="flex flex-col gap-3.5" role="status">
    {TranscriptionModelSizeSchema.options.map((size) => (
      <ModelOption inUse={false} key={size} label={size} name={size} spec="">
        Loading models…
      </ModelOption>
    ))}
  </div>
);

/** Small, Medium, Large: pick one, download or resume it. */
export function TranscriptionModels() {
  const load = useModelStore((state) => state.profiles);
  const progress = useModelStore((state) => state.downloadProgress);
  const loadingSize = useModelStore((state) => state.loadingSize);
  const modelStatus = useModelStore((state) => state.modelStatus);
  const error = useModelStore((state) => state.error);
  const selectProfile = useModelStore((state) => state.selectProfile);
  const selectingSize = useModelStore((state) => state.selectingSize);
  const busy = modelStatus === "loading" || modelStatus === "downloading";
  if (load.status === "loading") {
    return <LoadingProfiles />;
  }
  if (load.status === "error") {
    return (
      <CouldntLoad
        detail={load.detail}
        onRetry={retryProfiles}
        subject="the transcription models"
      />
    );
  }
  return (
    <div className="flex flex-col gap-3.5">
      {load.data.map((profile) => (
        <TranscriptionModelOption
          busy={busy}
          key={profile.size}
          onSelect={() => selectProfile(profile.size).catch(() => undefined)}
          profile={profile}
          state={transcriptionModelState({
            isLoading: loadingSize === profile.size,
            isStarting: selectingSize === profile.size,
            profile,
            progress: progress.get(profile.size),
          })}
        />
      ))}
      {error ? <InlineError className="px-6">{error}</InlineError> : null}
    </div>
  );
}
