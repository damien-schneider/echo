import { Button } from "@ctrl-ui/react/ui/button";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { DotIcon } from "@/components/ui/dot-icon";
import { getNormalizedOsPlatform } from "@/lib/os";

export const usesNativeTrafficLights = getNormalizedOsPlatform() === "mac";

const runWindowAction = (label: string, action: () => Promise<void>) => {
  action().catch((error) => console.error(`Failed to ${label} window`, error));
};

export function WindowControls() {
  if (usesNativeTrafficLights) {
    return null;
  }
  const currentWindow = getCurrentWindow();
  return (
    <div className="flex items-center gap-0.5">
      <Button
        aria-label="Minimize"
        iconOnly
        onClick={() =>
          runWindowAction("minimize", () => currentWindow.minimize())
        }
        size="sm"
        variant="quiet"
      >
        <DotIcon name="minus" size={13} />
      </Button>
      <Button
        aria-label="Maximize"
        iconOnly
        onClick={() =>
          runWindowAction("maximize", () => currentWindow.toggleMaximize())
        }
        size="sm"
        variant="quiet"
      >
        <DotIcon name="window" size={13} />
      </Button>
      <Button
        aria-label="Close"
        className="[--cui-button-hover-background:var(--e-rec)] [--cui-button-hover-foreground:white]"
        iconOnly
        onClick={() => runWindowAction("close", () => currentWindow.close())}
        size="sm"
        variant="quiet"
      >
        <DotIcon name="close" size={13} />
      </Button>
    </div>
  );
}
