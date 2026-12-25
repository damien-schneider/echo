import { Button } from "@ctrl-ui/react/ui/button";
import { useSetupShowsPermission } from "@/features/dictate/setup/use-setup-state";
import { accessibilityPermission } from "@/features/permissions/accessibility-permission";
import { microphonePermission } from "@/features/permissions/microphone-permission";
import type { MacosPermission } from "@/features/permissions/permission-lifecycle";
import {
  usePermission,
  usePermissionWatch,
} from "@/features/permissions/permissions-store";

const PermissionBanner = ({ permission }: { permission: MacosPermission }) => {
  usePermissionWatch(permission);
  const { act, state } = usePermission(permission);
  const isSetupStep = useSetupShowsPermission(permission.id);
  if (state === "granted" || isSetupStep) {
    return null;
  }
  const copy = permission.copy[state];
  const isBusy = state === "checking" || state === "requesting";
  const isError = state === "check_error" || state === "request_error";
  return (
    <section
      aria-live="polite"
      className="mb-4 flex items-center justify-between gap-4 rounded-(--radius-panel) bg-e-fill-1 px-6 py-4"
      role={isError ? "alert" : "status"}
    >
      <div className="min-w-0">
        <p className="font-medium text-sm">{copy.title}</p>
        <p className="mt-1 text-muted-foreground text-xs leading-relaxed">
          {copy.description}
        </p>
      </div>
      <Button
        disabled={isBusy}
        onClick={act}
        size="sm"
        tone="primary"
        type="button"
        variant="solid"
      >
        {copy.button}
      </Button>
    </section>
  );
};

/** System access Echo still lacks, above every page; also keeps the shared permission state fresh. */
export const PermissionBanners = () => (
  <>
    <PermissionBanner permission={accessibilityPermission} />
    <PermissionBanner permission={microphonePermission} />
  </>
);
