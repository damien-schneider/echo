import { DotProgress } from "@/components/ui/dot-progress";
import { CouldntLoad } from "@/features/load-states/couldnt-load";
import { InlineError } from "@/features/load-states/inline-error";
import { ModelAction } from "@/features/models/model-action";
import {
  pickedModelSize,
  type TranscriptionModelState,
  transcriptionModelState,
} from "@/features/models/transcription-model-state";
import { ChoiceList, ChoiceRow } from "@/features/settings/choice-list";
import { ChoiceListSkeleton } from "@/features/settings/choice-list-skeleton";
import {
  type TranscriptionModelSize,
  TranscriptionModelSizeSchema,
  type TranscriptionProfileStatus,
} from "@/lib/types";
import { retryProfiles, useModelStore } from "@/stores/model-store";

const STATUS_TEXT: Partial<Record<TranscriptionModelState["kind"], string>> = {
  downloading: "Downloading…",
  loading: "Loading…",
  paused: "Download paused.",
};

interface TranscriptionModelRowProps {
  busy: boolean;
  onFetch: () => void;
  profile: TranscriptionProfileStatus;
  state: TranscriptionModelState;
}

const FetchAction = ({
  busy,
  onFetch,
  profile,
  state,
}: TranscriptionModelRowProps) =>
  state.kind === "paused" || state.kind === "missing" ? (
    <ModelAction
      disabled={busy}
      kind={state.kind === "paused" ? "resume" : "download"}
      name={profile.label}
      onClick={onFetch}
    />
  ) : null;

const TranscriptionModelRow = (props: TranscriptionModelRowProps) => {
  const { busy, profile, state } = props;
  const status = STATUS_TEXT[state.kind];
  return (
    <ChoiceRow
      action={<FetchAction {...props} />}
      description={status ?? profile.description}
      detail={state.spec}
      disabled={busy || !profile.is_downloaded}
      progress={
        state.kind === "downloading" ? (
          <DotProgress
            label={`${profile.label} model download`}
            value={state.percentage}
          />
        ) : null
      }
      title={profile.label}
      tone={status ? "status" : undefined}
      value={profile.size}
    />
  );
};

interface TranscriptionModelsProps {
  description: string;
  title: string;
}

const LoadedModels = ({
  description,
  profiles,
  title,
}: TranscriptionModelsProps & { profiles: TranscriptionProfileStatus[] }) => {
  const progress = useModelStore((state) => state.downloadProgress);
  const loadingSize = useModelStore((state) => state.loadingSize);
  const selectingSize = useModelStore((state) => state.selectingSize);
  const modelStatus = useModelStore((state) => state.modelStatus);
  const selectProfile = useModelStore((state) => state.selectProfile);
  const busy = modelStatus === "loading" || modelStatus === "downloading";
  // A failure lands in the store's `error`, shown under the list.
  const select = (size: TranscriptionModelSize) =>
    selectProfile(size).catch(() => undefined);
  return (
    <ChoiceList
      description={description}
      onValueChange={select}
      title={title}
      value={pickedModelSize(profiles, selectingSize ?? loadingSize)}
    >
      {profiles.map((profile) => (
        <TranscriptionModelRow
          busy={busy}
          key={profile.size}
          onFetch={() => select(profile.size)}
          profile={profile}
          state={transcriptionModelState({
            isLoading: loadingSize === profile.size,
            isStarting: selectingSize === profile.size,
            profile,
            progress: progress.get(profile.size),
          })}
        />
      ))}
    </ChoiceList>
  );
};

/** Small, Medium, Large: pick one, download or resume it. */
export function TranscriptionModels(props: TranscriptionModelsProps) {
  const load = useModelStore((state) => state.profiles);
  const error = useModelStore((state) => state.error);
  if (load.status === "loading") {
    return (
      <ChoiceListSkeleton
        {...props}
        message="Loading transcription models…"
        rows={TranscriptionModelSizeSchema.options}
      />
    );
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
    <div className="flex flex-col gap-3">
      <LoadedModels {...props} profiles={load.data} />
      {error ? <InlineError className="px-6">{error}</InlineError> : null}
    </div>
  );
}
