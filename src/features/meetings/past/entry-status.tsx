import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@/components/ui/dot-icon";
import { DotProgress } from "@/components/ui/dot-progress";
import { batchStep, recordedSources } from "@/features/meetings/lib/batch-step";
import { MonoLabel } from "@/features/settings/mono-label";
import type { Meeting, MeetingStatus } from "@/lib/types";
import { useMeetingStore } from "@/stores/meeting-store";

interface StatusAction {
  label: string;
  primary: boolean;
}

interface StatusCopy {
  action: StatusAction;
  text: string;
}

const NEEDS_TRANSCRIPT = {
  error: {
    action: { label: "Transcribe", primary: false },
    text: "Not transcribed · transcription failed. The audio is saved.",
  },
  partial: {
    action: { label: "Retranscribe", primary: false },
    text: "Partial · part of the audio couldn’t be transcribed.",
  },
  recorded: {
    action: { label: "Transcribe", primary: true },
    text: "Not transcribed · the meeting models were missing.",
  },
} as const satisfies Partial<Record<MeetingStatus, StatusCopy>>;

type NeedsTranscriptStatus = keyof typeof NEEDS_TRANSCRIPT;

export const needsTranscript = (
  status: MeetingStatus
): status is NeedsTranscriptStatus => status in NEEDS_TRANSCRIPT;

export const StatusNote = ({ status }: { status: NeedsTranscriptStatus }) => (
  <p className="flex items-center gap-1.5 font-medium text-[12px] text-e-fg-2">
    <DotIcon className="text-e-fg-3" name="warning" size={13} />
    {NEEDS_TRANSCRIPT[status].text}
  </p>
);

interface TranscribeButtonProps {
  busy: boolean;
  disabled: boolean;
  onTranscribe: () => void;
  status: NeedsTranscriptStatus;
  /** Meeting title, so each row's button has its own name. */
  subject: string;
}

export const TranscribeButton = ({
  busy,
  disabled,
  onTranscribe,
  status,
  subject,
}: TranscribeButtonProps) => {
  const { label, primary } = NEEDS_TRANSCRIPT[status].action;
  return (
    <Button
      aria-label={busy ? `Transcribing ${subject}` : `${label} ${subject}`}
      disabled={disabled}
      onClick={onTranscribe}
      size="md"
      variant={primary ? "solid" : "surface"}
    >
      <DotIcon name={label === "Retranscribe" ? "redo" : "waveform"} />
      {busy ? "Transcribing…" : label}
    </Button>
  );
};

/** "Identifying speakers…  STEP 3 OF 4 · 64%" over a dotted track. */
export const BatchProgressLine = ({ meeting }: { meeting: Meeting }) => {
  const isCurrent = useMeetingStore((s) => s.currentMeetingId === meeting.id);
  const progress = useMeetingStore((s) => s.batchProgress);
  const sources = recordedSources(meeting);
  const step = isCurrent
    ? batchStep(progress, sources.length > 0 ? sources : ["mic"])
    : null;
  const count = step
    ? [
        `Step ${step.step} of ${step.total}`,
        step.percent === null ? null : `${step.percent}%`,
      ]
        .filter(Boolean)
        .join(" · ")
    : null;
  return (
    <div className="flex flex-col gap-2 pt-1">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[12.5px] text-e-fg-1">
          {step?.label ?? "Transcribing…"}
        </p>
        {count ? <MonoLabel tone="faint">{count}</MonoLabel> : null}
      </div>
      <DotProgress
        label={`${meeting.title} transcription`}
        value={step?.percent ?? null}
      />
    </div>
  );
};
