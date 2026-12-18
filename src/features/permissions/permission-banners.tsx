import { Button } from "@ctrl-ui/react/ui/button";
import { useState } from "react";
import type { DotGlyphName } from "@/components/ui/dot-glyphs";
import { DotIcon } from "@/components/ui/dot-icon";
import { useSetupShowsPermission } from "@/features/dictate/setup/use-setup-state";
import { accessibilityPermission } from "@/features/permissions/accessibility-permission";
import { microphonePermission } from "@/features/permissions/microphone-permission";
import type {
  MacosPermission,
  PermissionId,
  PermissionState,
} from "@/features/permissions/permission-lifecycle";
import {
  usePermission,
  usePermissionWatch,
} from "@/features/permissions/permissions-store";
import { useHasChanged } from "@/hooks/use-has-changed";
import { cn } from "@/lib/utils";

const PERMISSION_GLYPHS: Record<PermissionId, DotGlyphName> = {
  accessibility: "keyboard",
  microphone: "microphone",
};

type ShownState = Exclude<PermissionState, "granted">;

interface BannerCardProps {
  act: () => Promise<void>;
  permission: MacosPermission;
  state: ShownState;
}

const BannerCard = ({ act, permission, state }: BannerCardProps) => {
  const copy = permission.copy[state];
  const isError = state === "check_error" || state === "request_error";
  const wordsFade = useHasChanged(state);
  const titleId = `${permission.id}-permission-title`;
  return (
    <section
      aria-labelledby={titleId}
      aria-live="polite"
      className="flex items-center gap-4 rounded-3xl bg-e-fill-1 px-6 py-[18px] shadow-[inset_0_1px_2px_var(--e-inset-1)]"
      role={isError ? "alert" : "status"}
    >
      <DotIcon
        className={cn(
          "shrink-0 transition-colors duration-(--e-dur-2) ease-(--e-ease-out)",
          isError ? "text-e-rec-text" : "text-e-fg-2"
        )}
        name={isError ? "warning" : PERMISSION_GLYPHS[permission.id]}
        size={16}
      />
      {/* keyed on the state: each step's words fade in instead of popping */}
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col gap-1",
          wordsFade && "e-fade-in"
        )}
        key={state}
      >
        <p className="type-row-label text-e-fg-1" id={titleId}>
          {copy.title}
        </p>
        <p className="type-row-desc text-e-fg-3">{copy.description}</p>
      </div>
      {/* one width for every label, so the button never jumps between steps */}
      <Button
        className="min-w-[128px] shrink-0"
        disabled={state === "checking" || state === "requesting"}
        onClick={act}
        size="md"
        variant={state === "denied" ? "solid" : "surface"}
      >
        {copy.button}
      </Button>
    </section>
  );
};

const PermissionBanner = ({ permission }: { permission: MacosPermission }) => {
  usePermissionWatch(permission);
  const { act, state } = usePermission(permission);
  const isSetupStep = useSetupShowsPermission(permission.id);
  // "checking" is only the launch check: a granted Mac never sees the banner flash
  const isVisible = state !== "granted" && state !== "checking" && !isSetupStep;
  // the last words stay while the banner collapses
  const [shown, setShown] = useState<ShownState | null>(null);
  if (isVisible && shown !== state) {
    setShown(state);
  }
  return (
    <div
      className={cn(
        // visibility flips at the end of the collapse, so nothing hides early
        "grid transition-[grid-template-rows,opacity,visibility] duration-(--e-dur-3)",
        isVisible
          ? "visible grid-rows-[1fr] opacity-100 ease-(--e-ease-out)"
          : "invisible grid-rows-[0fr] opacity-0 ease-(--e-ease-in)"
      )}
      inert={!isVisible}
    >
      <div className="min-h-0 overflow-hidden">
        {shown ? (
          <div className="pb-4">
            <BannerCard act={act} permission={permission} state={shown} />
          </div>
        ) : null}
      </div>
    </div>
  );
};

/** System access Echo still lacks, above every page; also keeps the shared permission state fresh. */
export const PermissionBanners = () => (
  // -mb-4 cancels the page gap; each open banner brings its own
  <div className="-mb-4 flex flex-col">
    <PermissionBanner permission={accessibilityPermission} />
    <PermissionBanner permission={microphonePermission} />
  </div>
);
