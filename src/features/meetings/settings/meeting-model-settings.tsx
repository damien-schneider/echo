import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@/components/ui/dot-icon";
import { ConfirmIconButton } from "@/features/meetings/shared/confirm-icon-button";
import { DottedProgress } from "@/features/meetings/shared/dotted-progress";
import { thisDevice } from "@/features/meetings/shared/this-device";
import type { DownloadProgress } from "@/features/model-download/download-state";
import { useDiarizationModel } from "@/features/model-download/use-diarization-model";
import { useMeetingModel } from "@/features/model-download/use-meeting-model";
import { MonoLabel } from "@/features/settings/mono-label";
import { SettingRow } from "@/features/settings/setting-row";
import { SettingsSection } from "@/features/settings/settings-section";
import { formatModelSize } from "@/lib/utils/format";
import { useModelStore } from "@/stores/model-store";

interface MeetingModelState {
  download: () => Promise<void>;
  error?: string;
  progress?: DownloadProgress;
  remove: () => Promise<void>;
  status: {
    download_size_mb: number;
    downloaded: boolean;
    downloading: boolean;
    partial_download_mb: number | null;
    supported?: boolean;
  } | null;
}

interface ModelControlProps {
  engine: string;
  model: MeetingModelState;
  name: string;
}

const ModelControl = ({ engine, model, name }: ModelControlProps) => {
  const { status } = model;
  if (!status) {
    return null;
  }
  if (status.supported === false) {
    return <MonoLabel tone="faint">Not on {thisDevice()}</MonoLabel>;
  }
  if (status.downloading) {
    const percent = Math.round(model.progress?.percentage ?? 0);
    return (
      <div className="flex w-40 items-center gap-3">
        <DottedProgress label={`${name} download`} value={percent} />
        <MonoLabel tone="faint">{percent}%</MonoLabel>
      </div>
    );
  }
  if (status.downloaded) {
    return (
      <div className="flex items-center gap-3">
        <MonoLabel tone="faint">
          {engine} · {formatModelSize(status.download_size_mb)}
        </MonoLabel>
        <ConfirmIconButton label={`Delete ${name}`} onConfirm={model.remove} />
      </div>
    );
  }
  return (
    <Button
      onClick={() => {
        model.download().catch(() => undefined);
      }}
      size="md"
      variant="surface"
    >
      <DotIcon name="download" />
      {status.partial_download_mb === null ? "Download" : "Resume"}
    </Button>
  );
};

interface MeetingModelRowProps {
  description: string;
  engine: string;
  model: MeetingModelState;
  name: string;
  title?: string;
}

const MeetingModelRow = ({
  description,
  engine,
  model,
  name,
  title = name,
}: MeetingModelRowProps) => (
  <SettingRow description={model.error ?? description} title={title}>
    <ModelControl engine={engine} model={model} name={name} />
  </SettingRow>
);

const useFallbackModelLabel = () =>
  useModelStore(
    (s) => s.profiles.find((profile) => profile.is_active)?.label ?? null
  );

interface VoxtralRowProps {
  /** The new-meeting card names it by what it does for the next meeting. */
  compact?: boolean;
}

export const VoxtralRow = ({ compact = false }: VoxtralRowProps) => {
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
};

const SpeakerDetectionRow = () => {
  const speakerDetection = useDiarizationModel();
  return (
    <MeetingModelRow
      description="Tells voices apart. Meetings wait for it before they are transcribed."
      engine="Sortformer"
      model={speakerDetection}
      name="Speaker detection"
    />
  );
};

export const MeetingModelSettings = () => (
  <SettingsSection
    description={`Downloaded once, then everything runs on ${thisDevice()}.`}
    title="Meeting models"
  >
    <VoxtralRow />
    <SpeakerDetectionRow />
  </SettingsSection>
);
