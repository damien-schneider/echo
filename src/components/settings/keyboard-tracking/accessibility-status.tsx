import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@/components/ui/dot-icon";
import { accessibilityPermission } from "@/features/permissions/accessibility-permission";
import type { PermissionState } from "@/features/permissions/permission-lifecycle";
import { usePermission } from "@/features/permissions/permissions-store";
import { SettingRow } from "@/features/settings/setting-row";
import { getNormalizedOsPlatform } from "@/lib/os";

const AccessControl = ({
  onAllow,
  state,
}: {
  onAllow: () => void;
  state: PermissionState;
}) => {
  if (state === "granted") {
    return (
      <span className="type-row-desc flex items-center gap-1.5 text-e-fg-1">
        <DotIcon name="check" size={13} />
        Allowed
      </span>
    );
  }
  if (state === "checking" || state === "requesting") {
    return <span className="type-row-desc text-e-fg-3">Checking…</span>;
  }
  return (
    <Button onClick={onAllow} size="md" variant="surface">
      {state === "check_error" || state === "verifying"
        ? "Check again"
        : "Allow"}
    </Button>
  );
};

/** macOS Accessibility status for typed-text tracking, with a way to grant it. */
export const AccessibilityStatus = () => {
  const { act, state } = usePermission(accessibilityPermission);
  if (getNormalizedOsPlatform() !== "mac") {
    return null;
  }
  return (
    <SettingRow
      description="macOS lets Echo read what you type."
      title="Accessibility"
    >
      <AccessControl onAllow={act} state={state} />
    </SettingRow>
  );
};
