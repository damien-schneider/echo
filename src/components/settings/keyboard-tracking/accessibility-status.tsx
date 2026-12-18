import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import { accessibilityPermission } from "@/features/permissions/accessibility-permission";
import type { PermissionState } from "@/features/permissions/lifecycle/permission-lifecycle";
import { usePermission } from "@/features/permissions/lifecycle/permissions-store";
import { MonoLabel } from "@/features/settings/mono-label";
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
      <span className="flex items-center gap-1.5 text-e-fg-1">
        <DotIcon name="check" size={13} />
        <MonoLabel className="tracking-[0.5px]" tone="lit">
          Allowed
        </MonoLabel>
      </span>
    );
  }
  if (state === "checking" || state === "requesting") {
    return <MonoLabel tone="faint">Checking</MonoLabel>;
  }
  return (
    // The banner's words for the same state, so both offer one action
    <Button onClick={onAllow} size="md" variant="surface">
      {accessibilityPermission.copy[state].button}
    </Button>
  );
};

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
