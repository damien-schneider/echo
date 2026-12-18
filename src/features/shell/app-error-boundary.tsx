import { Button } from "@ctrl-ui/react/ui/button";
import type { ReactNode } from "react";
import { DotIcon } from "@/components/ui/dot-icon";
import { WindowControls } from "@/components/ui/window-controls";
import { StatusPanel } from "@/features/settings/status-panel";
import { PageErrorBoundary } from "@/features/shell/page-error-boundary";
import { TRY_AGAIN } from "@/lib/copy";

const reloadEcho = () => window.location.reload();

const appCrash = (detail: string, reset: () => void) => (
  <div className="flex min-h-0 flex-1 flex-col starting:opacity-0 transition-opacity duration-(--e-dur-2) ease-(--e-ease-out)">
    {/* the crashed title bar took the drag area and window buttons with it */}
    <header
      className="flex h-10 shrink-0 items-center justify-end px-5"
      data-tauri-drag-region
    >
      <WindowControls />
    </header>
    <div className="flex flex-1 flex-col justify-center pb-10">
      <StatusPanel
        actions={
          <>
            <Button onClick={reset} size="md" variant="surface">
              <DotIcon name="redo" />
              {TRY_AGAIN}
            </Button>
            <Button
              onClick={reloadEcho}
              size="md"
              tone="primary"
              variant="solid"
            >
              Reload Echo
            </Button>
          </>
        }
        description="Your recordings and settings are safe. Reload Echo to carry on."
        detail={detail}
        role="alert"
        title="Echo couldn’t show this window"
        visual={<DotIcon className="text-e-fg-1" name="warning" size={22} />}
      />
    </div>
  </div>
);

/** Last line of defence: a crash in the shell or a dialog leaves a way back, not a blank window. */
export function AppErrorBoundary({ children }: { children: ReactNode }) {
  return (
    <PageErrorBoundary fallback={appCrash} resetKey="app">
      {children}
    </PageErrorBoundary>
  );
}
