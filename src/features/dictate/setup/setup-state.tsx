import { Button } from "@ctrl-ui/react/ui/button";
import type { ReactNode } from "react";
import { DotIcon } from "@/components/ui/dot-icon";
import { DotProgress } from "@/components/ui/dot-progress";
import {
  type SetupStepId,
  timeLeftPhrase,
} from "@/features/dictate/setup/setup-steps";
import type { useSetupState } from "@/features/dictate/setup/use-setup-state";
import { accessibilityPermission } from "@/features/permissions/accessibility-permission";
import { useDictateShortcutName } from "@/features/shortcuts/use-dictate-keys";
import { getNormalizedOsPlatform, thisDevice } from "@/lib/os";
import {
  formatDownloadProgress,
  formatModelSize,
  megabytesFromBytes,
} from "@/lib/utils/format";
import { profilesOf, useModelStore } from "@/stores/model-store";

type DictateSetup = ReturnType<typeof useSetupState>;

const MicrophoneStep = ({ setup }: { setup: DictateSetup }) => (
  <div className="flex items-center gap-6 rounded-3xl px-6 py-[22px]">
    <p className="type-body-lg flex-1 text-e-fg-1">
      {`Echo can’t hear you yet. ${getNormalizedOsPlatform() === "mac" ? "macOS" : "Your system"} asks once, then ${useDictateShortcutName()} starts listening.`}
    </p>
    <Button
      onClick={setup.permissions.allowMicrophone}
      size="md"
      variant="solid"
    >
      <DotIcon name="microphone" />
      Allow microphone
    </Button>
  </div>
);

const useModelLine = () => {
  const profiles = useModelStore(profilesOf);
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
  const done = megabytesFromBytes(download.downloaded);
  const total = megabytesFromBytes(download.total) || active.download_size_mb;
  const left = timeLeftPhrase(total - done, stats.get(active.size)?.speed ?? 0);
  const text = `Downloading the ${active.label} model: ${formatDownloadProgress(done, total, "sentence")}${left ? `, ${left}` : ""}.`;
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
        <p className="text-[14px] text-e-fg-2 tabular-nums leading-[1.5]">
          {line.text}
        </p>
        <DotProgress
          label={`${line.active.label} model download`}
          value={line.download.percentage}
        />
      </div>
    );
  }
  return (
    <div className="flex items-center gap-5 px-6">
      <p className="flex-1 text-[14px] text-e-fg-2 leading-[1.5]">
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
    <p className="flex-1 text-[14px] text-e-fg-2 leading-[1.5]">
      Echo needs Accessibility to paste into other apps.
    </p>
    <Button
      onClick={setup.permissions.allowAccessibility}
      size="md"
      variant="surface"
    >
      {accessibilityPermission.copy.denied.button}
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
        {`Everything stays on ${thisDevice()}.`}
      </p>
    </section>
  );
}
