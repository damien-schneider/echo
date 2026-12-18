import { cn } from "@ctrl-ui/react/lib/cn";
import { DotProgress } from "@/components/ui/dot-progress";
import { ConfirmButton } from "@/features/controls/confirm-button";
import { useDiarizationModel } from "@/features/model-download/use-diarization-model";
import { useMeetingModel } from "@/features/model-download/use-meeting-model";
import {
  ModelAction,
  type ModelActionKind,
} from "@/features/models/model-option";
import { MonoLabel } from "@/features/settings/mono-label";
import { SettingRow } from "@/features/settings/setting-row";
import { SettingsSection } from "@/features/settings/settings-section";
import { useHasChanged } from "@/hooks/use-has-changed";
import { thisDevice } from "@/lib/os";
import {
  formatDownloadProgress,
  formatModelSize,
  megabytesFromBytes,
} from "@/lib/utils/format";
import { profilesOf, useModelStore } from "@/stores/model-store";

type MeetingModelState = ReturnType<typeof useMeetingModel>;

interface ModelControlProps {
  engine: string;
  model: MeetingModelState;
  name: string;
}

function DownloadingControl({
  model,
  name,
}: Omit<ModelControlProps, "engine">) {
  const totalMb =
    megabytesFromBytes(model.progress?.total ?? 0) ||
    (model.status?.download_size_mb ?? 0);
  return (
    <div className="flex w-56 items-center gap-3">
      <DotProgress
        className="min-w-0 flex-1"
        label={`${name} download`}
        value={model.progress?.percentage ?? 0}
      />
      <MonoLabel className="shrink-0 tabular-nums" tone="faint">
        {formatDownloadProgress(
          megabytesFromBytes(model.progress?.downloaded ?? 0),
          totalMb
        )}
      </MonoLabel>
    </div>
  );
}

const downloadKind = (model: MeetingModelState): ModelActionKind => {
  if (model.error) {
    return "retry";
  }
  return model.status?.partial_download_mb == null ? "download" : "resume";
};

function ModelControl({ engine, model, name }: ModelControlProps) {
  const { status } = model;
  if (!status) {
    return null;
  }
  if (status.supported === false) {
    return <MonoLabel tone="faint">Not on {thisDevice()}</MonoLabel>;
  }
  if (status.downloading) {
    return <DownloadingControl model={model} name={name} />;
  }
  if (status.downloaded) {
    return (
      <div className="flex items-center gap-3">
        <MonoLabel tone="faint">
          {engine} · {formatModelSize(status.download_size_mb)}
        </MonoLabel>
        <ConfirmButton
          iconOnly
          label="Remove"
          onConfirm={model.remove}
          subject={name}
        />
      </div>
    );
  }
  return (
    <ModelAction
      kind={downloadKind(model)}
      name={name}
      onClick={() => {
        model.download().catch(() => undefined);
      }}
    />
  );
}

interface MeetingModelRowProps {
  description: string;
  engine: string;
  model: MeetingModelState;
  name: string;
  title?: string;
}

const controlKey = ({ status }: MeetingModelState) => {
  if (status?.downloading) {
    return "downloading";
  }
  return status?.downloaded ? "downloaded" : "missing";
};

function MeetingModelRow({
  description,
  engine,
  model,
  name,
  title = name,
}: MeetingModelRowProps) {
  const control = controlKey(model);
  const fades = useHasChanged(control);
  return (
    <SettingRow description={model.error ?? description} title={title}>
      {/* Keyed: each new control fades in where the last one was. */}
      <div className={cn(fades && "e-fade-in")} key={control}>
        <ModelControl engine={engine} model={model} name={name} />
      </div>
    </SettingRow>
  );
}

const useFallbackModelLabel = () =>
  useModelStore(
    (state) =>
      profilesOf(state).find((profile) => profile.is_active)?.label ?? null
  );

interface VoxtralRowProps {
  /** The new-meeting card names it by what it does for the next meeting. */
  compact?: boolean;
}

export function VoxtralRow({ compact = false }: VoxtralRowProps) {
  const voxtral = useMeetingModel();
  const fallback = useFallbackModelLabel();
  const size = voxtral.status
    ? `${formatModelSize(voxtral.status.download_size_mb)}. `
    : "";
  const until = fallback
    ? `Until then, meetings use ${fallback}.`
    : "Until then, meetings use your dictation model.";
  return (
    <MeetingModelRow
      description={
        compact
          ? `${size}Needs 16 GB of memory.`
          : `Transcribes meetings live with better accuracy. ${until} Needs an Apple Silicon Mac with 16 GB of memory.`
      }
      engine="Voxtral"
      model={voxtral}
      name="Voxtral Realtime"
      title={compact ? "Live transcript: Voxtral Realtime" : undefined}
    />
  );
}

function SpeakerDetectionRow() {
  const speakerDetection = useDiarizationModel();
  return (
    <MeetingModelRow
      description="Tells voices apart. Meetings wait for it before they are transcribed."
      engine="Sortformer"
      model={speakerDetection}
      name="Speaker detection"
    />
  );
}

export function MeetingModelSettings() {
  return (
    <SettingsSection
      description={`Downloaded once, then everything runs on ${thisDevice()}.`}
      title="Meeting models"
    >
      <VoxtralRow />
      <SpeakerDetectionRow />
    </SettingsSection>
  );
}
