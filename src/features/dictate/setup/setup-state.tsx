import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import type { ReactNode } from "react";
import { DotProgress } from "@/components/ui/dot-progress";
import { usePresence } from "@/features/controls/presence";
import { PresenceItem } from "@/features/controls/presence-item";
import { CrossFade } from "@/features/cross-fade/cross-fade";
import {
  type SetupStepId,
  timeLeftPhrase,
} from "@/features/dictate/setup/setup-steps";
import type { useSetupState } from "@/features/dictate/setup/use-setup-state";
import { accessibilityPermission } from "@/features/permissions/accessibility-permission";
import { microphonePermission } from "@/features/permissions/microphone-permission";
import { getNormalizedOsPlatform, thisDevice } from "@/lib/os";
import {
  formatDownloadProgress,
  formatModelSize,
  megabytesFromBytes,
} from "@/lib/utils/format";
import { profilesOf, useModelStore } from "@/stores/model-store";

type DictateSetup = ReturnType<typeof useSetupState>;

/** Beside the Accessibility step, the shared "Allow access" would not say which. */
const allowMicrophoneLabel = () =>
  getNormalizedOsPlatform() === "windows"
    ? microphonePermission.copy.denied.button
    : "Allow microphone";

const MicrophoneStep = ({ setup }: { setup: DictateSetup }) => (
  <div className="flex items-center gap-6 rounded-3xl px-6 py-[22px]">
    <p className="type-body-lg flex-1 text-e-fg-1">
      Echo can’t hear you yet. {microphonePermission.copy.denied.description}
    </p>
    <Button
      onClick={setup.permissions.allowMicrophone}
      size="md"
      variant="solid"
    >
      <DotIcon name="microphone" />
      {allowMicrophoneLabel()}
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
        <p className="type-body-sm text-e-fg-2 tabular-nums">{line.text}</p>
        <DotProgress
          label={`${line.active.label} model download`}
          value={line.download.percentage}
        />
      </div>
    );
  }
  return (
    <div className="flex items-center gap-5 px-6">
      <p className="type-body-sm flex-1 text-e-fg-2">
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
    <p className="type-body-sm flex-1 text-e-fg-2">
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

export function DictateSetupSteps({ setup }: { setup: DictateSetup }) {
  const count = setup.steps.length;
  const steps = usePresence(setup.steps, (step) => step);
  return (
    <section
      aria-labelledby="dictate-setup-title"
      className="flex flex-col gap-7"
    >
      <div className="flex items-center gap-[18px] px-6">
        <CrossFade swapKey={String(count)}>
          <span className="type-display text-e-fg-1 tabular-nums">{count}</span>
        </CrossFade>
        <h2
          className="type-heading font-medium text-e-fg-1"
          id="dictate-setup-title"
        >
          {count === 1 ? "step" : "steps"} before your first dictation
        </h2>
      </div>
      {/* Each step carries half the gap above and below it, so a finished step closes up with its space. */}
      <div className="-my-2.5 flex flex-col">
        {steps.map(({ item: step, key, phase }) => {
          const StepView = STEP_VIEWS[step];
          return (
            <PresenceItem key={key} phase={phase}>
              <div className="py-2.5">
                <StepView setup={setup} />
              </div>
            </PresenceItem>
          );
        })}
      </div>
      <p className="type-row-desc flex items-center gap-2 px-6 text-e-fg-3">
        <DotIcon name="lock" size={13} />
        {`Everything stays on ${thisDevice()}.`}
      </p>
    </section>
  );
}
