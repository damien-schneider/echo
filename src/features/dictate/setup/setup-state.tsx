import { Button } from "@ctrl-ui/react/ui/button";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { DownloadProgressLine } from "@/components/model-selector/download-progress-line";
import { DotIcon } from "@/components/ui/dot-icon";
import { shortcutKeyLabels } from "@/features/dictate/record/shortcut-keys";
import {
  type SetupStepId,
  timeLeftPhrase,
} from "@/features/dictate/setup/setup-steps";
import type { useSetupState } from "@/features/dictate/setup/use-setup-state";
import { getNormalizedOsPlatform } from "@/lib/os";
import { errorMessage } from "@/lib/utils";
import { formatModelSize } from "@/lib/utils/format";
import { useModelStore } from "@/stores/model-store";
import { useSetting } from "@/stores/settings-store";

type DictateSetup = ReturnType<typeof useSetupState>;

const BYTES_PER_MB = 1024 * 1024;

const reportFailure = (action: () => Promise<unknown>) => () =>
  action().catch((error: unknown) =>
    toast.error(errorMessage(error, "Couldn't open System Settings"))
  );

const useShortcutName = () => {
  const binding = useSetting("bindings")?.transcribe?.current_binding;
  return binding
    ? shortcutKeyLabels(binding, getNormalizedOsPlatform()).join(" ")
    : "your shortcut";
};

const MicrophoneStep = ({ setup }: { setup: DictateSetup }) => (
  <div className="flex items-center gap-6 rounded-3xl px-6 py-[22px]">
    <p className="type-body-lg flex-1 text-e-fg-1">
      {`Echo can’t hear you yet. ${getNormalizedOsPlatform() === "mac" ? "macOS" : "Your system"} asks once, then ${useShortcutName()} starts listening.`}
    </p>
    <Button
      onClick={reportFailure(setup.permissions.allowMicrophone)}
      size="md"
      variant="solid"
    >
      <DotIcon name="microphone" />
      Allow microphone
    </Button>
  </div>
);

const useModelLine = () => {
  const profiles = useModelStore((state) => state.profiles);
  const progress = useModelStore((state) => state.downloadProgress);
  const stats = useModelStore((state) => state.downloadStats);
  const active = profiles.find((profile) => profile.is_active);
  if (!active) {
    return null;
  }
  const download = progress.get(active.size);
  if (!download) {
    return { active, download: null, text: null };
  }
  const done = download.downloaded / BYTES_PER_MB;
  const total = download.total / BYTES_PER_MB || active.download_size_mb;
  const left = timeLeftPhrase(total - done, stats.get(active.size)?.speed ?? 0);
  const text = `Downloading the ${active.label} model: ${Math.round(done)} of ${formatModelSize(total)}${left ? `, ${left}` : ""}.`;
  return { active, download, text };
};

const ModelStep = ({ setup }: { setup: DictateSetup }) => {
  const line = useModelLine();
  if (!line) {
    return null;
  }
  if (line.download) {
    return (
      <div className="flex flex-col gap-2 px-6">
        <p className="type-body text-[14px] text-e-fg-2">{line.text}</p>
        <DownloadProgressLine
          label={`${line.active.label} model download`}
          percentage={line.download.percentage}
        />
      </div>
    );
  }
  return (
    <div className="flex items-center gap-5 px-6">
      <p className="type-body flex-1 text-[14px] text-e-fg-2">
        {`Echo needs the ${line.active.label} model to write what you say (${formatModelSize(line.active.download_size_mb)}).`}
      </p>
      <Button onClick={setup.model.resolve} size="md" variant="surface">
        <DotIcon name="download" />
        {setup.model.resolveLabel}
      </Button>
    </div>
  );
};

const AccessibilityStep = ({ setup }: { setup: DictateSetup }) => (
  <div className="flex items-center gap-5 px-6">
    <p className="type-body flex-1 text-[14px] text-e-fg-2">
      Echo needs Accessibility to paste into other apps.
    </p>
    <Button
      onClick={reportFailure(setup.permissions.openAccessibility)}
      size="md"
      variant="surface"
    >
      Open System Settings
      <DotIcon className="text-e-fg-3" name="external" size={13} />
    </Button>
  </div>
);

const STEP_VIEWS: Record<
  SetupStepId,
  (props: { setup: DictateSetup }) => ReactNode
> = {
  accessibility: AccessibilityStep,
  microphone: MicrophoneStep,
  model: ModelStep,
};

/** "3 steps before your first dictation", with the action for each. */
export function DictateSetupSteps({ setup }: { setup: DictateSetup }) {
  const count = setup.steps.length;
  const computer = getNormalizedOsPlatform() === "mac" ? "Mac" : "computer";
  return (
    <section
      aria-labelledby="dictate-setup-title"
      className="flex flex-col gap-7"
    >
      <div className="flex items-center gap-[18px] px-6">
        <span className="font-bold font-dot text-[64px] text-e-fg-1 leading-none">
          {count}
        </span>
        <h2
          className="font-medium text-[18px] text-e-fg-1"
          id="dictate-setup-title"
        >
          {count === 1 ? "step" : "steps"} before your first dictation
        </h2>
      </div>
      <div className="flex flex-col gap-5">
        {setup.steps.map((step) => {
          const StepView = STEP_VIEWS[step];
          return <StepView key={step} setup={setup} />;
        })}
      </div>
      <p className="flex items-center gap-2 px-6 text-[12px] text-e-fg-3">
        <DotIcon name="lock" size={13} />
        {`Everything stays on this ${computer}.`}
      </p>
    </section>
  );
}
