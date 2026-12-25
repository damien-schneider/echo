import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import { DotProgress } from "@/components/ui/dot-progress";
import { IslandCloseButton } from "@/features/overlay-notification/activity/island-buttons";
import type { PolishModelProgress } from "@/features/polish/polish-model-state";
import {
  polishStatusCopy,
  polishStatusDescription,
} from "@/features/polish/polish-status-copy";
import type { PolishStatus } from "@/lib/types";
import { formatModelSize } from "@/lib/utils/format";

interface PolishModelPanelProps {
  error?: string;
  onClose: () => void;
  onDownload: () => Promise<void>;
  onRepair: () => Promise<void>;
  progress?: PolishModelProgress;
  status: PolishStatus;
}

type PolishState = PolishStatus["state"];

const isBusyState = (state: PolishState) =>
  state === "preparing" ||
  state === "downloading" ||
  state === "verifying" ||
  state === "loading";

const STATUS_GLYPH = {
  not_downloaded: "download",
  ready: "check",
  repair: "warning",
} as const;

const StatusGlyph = ({ state }: { state: PolishState }) =>
  state === "not_downloaded" || state === "ready" || state === "repair" ? (
    <DotIcon className="text-e-fg-1" name={STATUS_GLYPH[state]} size={15} />
  ) : null;

interface PolishProgressProps {
  progress?: PolishModelProgress;
  state: PolishState;
}

const PROGRESS_LABEL: Partial<Record<PolishState, string>> = {
  downloading: "Language model download",
  loading: "Language model loading",
  preparing: "Language model preparation",
  verifying: "Language model verification",
};

// a figure only once Rust reports bytes for this phase; until then the line pulses
const reportedPercentage = ({ progress, state }: PolishProgressProps) => {
  if (state === "downloading" && progress?.phase === "download") {
    return progress.percentage;
  }
  if (state === "verifying" && progress?.phase === "verification") {
    return progress.percentage;
  }
  return null;
};

const PolishProgress = ({ progress, state }: PolishProgressProps) => {
  const label = PROGRESS_LABEL[state];
  return label ? (
    <DotProgress
      label={label}
      value={reportedPercentage({ progress, state })}
    />
  ) : null;
};

interface PolishPanelHeaderProps extends PolishProgressProps {
  onClose: () => void;
}

const PolishPanelHeader = ({
  onClose,
  progress,
  state,
}: PolishPanelHeaderProps) => {
  const percentage = reportedPercentage({ progress, state });
  const isBusy = isBusyState(state);
  return (
    <div className="flex items-center gap-2.5">
      <StatusGlyph state={state} />
      <div className="flex min-w-0 flex-1 items-baseline gap-1.5">
        <h2
          className={
            isBusy
              ? "type-label truncate text-e-fg-2"
              : "type-body-sm truncate font-medium text-e-fg-1"
          }
        >
          {polishStatusCopy[state].title}
        </h2>
        {percentage === null ? null : (
          <span className="echo-island-activity-figure">
            {Math.round(percentage)}%
          </span>
        )}
      </div>
      <IslandCloseButton
        label="Close the language model panel"
        onClose={onClose}
        tone={isBusy ? "raised" : "ghost"}
      />
    </div>
  );
};

const PolishPanelAction = ({
  onClose,
  onDownload,
  onRepair,
  status,
}: Pick<
  PolishModelPanelProps,
  "onClose" | "onDownload" | "onRepair" | "status"
>) => {
  if (status.state === "not_downloaded") {
    return (
      <Button onClick={onDownload} size="sm" variant="solid">
        <DotIcon name="download" />
        {status.model
          ? `Download ${formatModelSize(status.model.download_size_mb)}`
          : "Download"}
      </Button>
    );
  }
  if (status.state === "repair") {
    return (
      <Button onClick={onRepair} size="sm" variant="solid">
        Repair Polish
      </Button>
    );
  }
  if (status.state === "ready") {
    return (
      <Button onClick={onClose} size="sm" variant="surface">
        Done
      </Button>
    );
  }
  return null;
};

const panelDescription = (status: PolishStatus) =>
  status.state === "ready"
    ? "Select text, open the island and click Polish."
    : polishStatusDescription(status);

// Clamped to fit the island; the full reason stays selectable and in the tooltip.
const PanelProblem = ({ problem }: { problem: string }) => (
  <p
    className="type-row-desc line-clamp-3 select-text text-e-fg-3 leading-[1.4]"
    role="alert"
    title={problem}
  >
    {problem}
  </p>
);

export const PolishModelPanel = ({
  error,
  onClose,
  onDownload,
  onRepair,
  progress,
  status,
}: PolishModelPanelProps) => {
  const problem = error ?? (status.state === "repair" ? status.message : null);
  const isBusy = isBusyState(status.state);
  return (
    <dialog
      aria-busy={isBusy}
      aria-label="Language model"
      className="echo-island-panel m-0 flex flex-col gap-2.5 border-0"
      data-compact={isBusy}
      data-polish-status-layer={status.state}
      data-state={status.state}
      open={true}
    >
      <PolishPanelHeader
        onClose={onClose}
        progress={progress}
        state={status.state}
      />
      {isBusy ? null : (
        <p className="type-label text-e-fg-2 leading-normal">
          {panelDescription(status)}
        </p>
      )}
      <PolishProgress progress={progress} state={status.state} />
      {problem ? <PanelProblem problem={problem} /> : null}
      {isBusy ? null : (
        <div className="flex justify-end">
          <PolishPanelAction
            onClose={onClose}
            onDownload={onDownload}
            onRepair={onRepair}
            status={status}
          />
        </div>
      )}
    </dialog>
  );
};
