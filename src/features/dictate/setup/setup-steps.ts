import {
  needsGrant,
  type PermissionState,
} from "@/features/permissions/lifecycle/permission-lifecycle";

export type SetupStepId = "microphone" | "model" | "accessibility";

/** "missing" only when the system says so; unknown never blocks dictation. */
export type Readiness = "missing" | "ready" | "unknown";

export const missingSetupSteps = (
  readiness: Record<SetupStepId, Readiness>
): SetupStepId[] =>
  (["microphone", "model", "accessibility"] as const).filter(
    (step) => readiness[step] === "missing"
  );

/** Failed checks and requests are "unknown": the shell banner reports those. */
export const permissionReadiness = (state: PermissionState): Readiness => {
  if (state === "granted") {
    return "ready";
  }
  return needsGrant(state) ? "missing" : "unknown";
};

const SECONDS_PER_MINUTE = 60;

/** "about a minute left" from what is left and the current speed. */
export const timeLeftPhrase = (
  remainingMb: number,
  speedMbPerSecond: number
) => {
  if (!(speedMbPerSecond > 0) || remainingMb <= 0) {
    return null;
  }
  const minutes = Math.round(
    remainingMb / speedMbPerSecond / SECONDS_PER_MINUTE
  );
  if (minutes < 1) {
    return "less than a minute left";
  }
  return minutes === 1
    ? "about a minute left"
    : `about ${minutes} minutes left`;
};
