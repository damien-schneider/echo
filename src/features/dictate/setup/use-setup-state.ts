import {
  missingSetupSteps,
  permissionReadiness,
  type Readiness,
} from "@/features/dictate/setup/setup-steps";
import { useTranscriptionReadiness } from "@/features/models/use-transcription-readiness";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { accessibilityPermission } from "@/features/permissions/accessibility-permission";
import { microphonePermission } from "@/features/permissions/microphone-permission";
import type { PermissionId } from "@/features/permissions/permission-lifecycle";
import {
  usePermission,
  usePermissionsStore,
} from "@/features/permissions/permissions-store";
import { getNormalizedOsPlatform } from "@/lib/os";

const usePermissionReadiness = (): Record<PermissionId, Readiness> => {
  const states = usePermissionsStore((store) => store.states);
  return {
    accessibility:
      getNormalizedOsPlatform() === "mac"
        ? permissionReadiness(states.accessibility)
        : "ready",
    microphone: permissionReadiness(states.microphone),
  };
};

/** Dictate › Record lists this access as a setup step, so the shell banner stands down. */
export const useSetupShowsPermission = (id: PermissionId) => {
  const readiness = usePermissionReadiness();
  const isOnRecord = useNavigationStore(
    (state) => state.tab === "dictate" && state.pages.dictate === "record"
  );
  return isOnRecord && readiness[id] === "missing";
};

/** Which of microphone, accessibility and model are still missing, with the model's state. */
export const useDictateReadiness = () => {
  const model = useTranscriptionReadiness();
  const readiness = {
    ...usePermissionReadiness(),
    model: model.known && !model.ready ? "missing" : "ready",
  } satisfies Record<string, Readiness>;
  return { model, readiness };
};

/** What still stands between the user and a first dictation. */
export const useSetupState = () => {
  const microphone = usePermission(microphonePermission);
  const accessibility = usePermission(accessibilityPermission);
  const { model, readiness } = useDictateReadiness();
  const steps = missingSetupSteps(readiness);
  const permissions = {
    allowMicrophone: microphone.request,
    allowAccessibility: accessibility.request,
  };
  return { model, permissions, steps };
};
