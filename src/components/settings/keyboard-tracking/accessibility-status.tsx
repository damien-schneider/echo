import { Button } from "@ctrl-ui/react/ui/button";
import { useEffect, useState } from "react";
import {
  checkAccessibilityPermission,
  requestAccessibilityPermission,
} from "tauri-plugin-macos-permissions-api";
import { DotIcon } from "@/components/ui/dot-icon";
import { MonoLabel } from "@/features/settings/mono-label";
import { SettingRow } from "@/features/settings/setting-row";
import { getNormalizedOsPlatform } from "@/lib/os";

type AccessState = "checking" | "allowed" | "denied" | "error";

const readAccess = async (): Promise<AccessState> => {
  try {
    return (await checkAccessibilityPermission()) ? "allowed" : "denied";
  } catch {
    return "error";
  }
};

const AccessControl = ({
  onAllow,
  state,
}: {
  onAllow: () => void;
  state: AccessState;
}) => {
  if (state === "allowed") {
    return (
      <span className="flex items-center gap-1.5 text-e-fg-1">
        <DotIcon name="check" size={13} />
        <MonoLabel className="tracking-[0.5px]" tone="lit">
          Allowed
        </MonoLabel>
      </span>
    );
  }
  if (state === "checking") {
    return <MonoLabel tone="faint">Checking</MonoLabel>;
  }
  return (
    <Button onClick={onAllow} size="sm" variant="surface">
      {state === "error" ? "Check again" : "Allow"}
    </Button>
  );
};

/** macOS Accessibility status for typed-text tracking, with a way to grant it. */
export const AccessibilityStatus = () => {
  const [state, setState] = useState<AccessState>("checking");
  useEffect(() => {
    let stopped = false;
    readAccess().then((next) => {
      if (!stopped) {
        setState(next);
      }
    });
    return () => {
      stopped = true;
    };
  }, []);
  if (getNormalizedOsPlatform() !== "mac") {
    return null;
  }
  const allow = async () => {
    if (state === "denied") {
      await requestAccessibilityPermission().catch(() => undefined);
    }
    setState(await readAccess());
  };
  return (
    <SettingRow
      description="macOS lets Echo read what you type."
      title="Accessibility"
    >
      <AccessControl onAllow={allow} state={state} />
    </SettingRow>
  );
};
