import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { getNormalizedOsPlatform } from "@/lib/os";

const platform = getNormalizedOsPlatform();

export const usesNativeTrafficLights = platform === "mac";

// macOS and Windows get the system's own buttons back in window_chrome.rs
const drawsWindowButtons = platform === "linux";

const runWindowAction = (label: string, action: () => Promise<void>) => {
  action().catch((error) => console.error(`Failed to ${label} window`, error));
};

export function WindowControls() {
  if (!drawsWindowButtons) {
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
