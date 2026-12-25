import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { DotIcon } from "@echo/ui/dot-icon";
import { FileTranscriptionCenter } from "@/components/file-transcription-center";
import { AboutDialog } from "@/components/settings/about/about-dialog";
import {
  usesNativeTrafficLights,
  WindowControls,
} from "@/components/ui/window-controls";
import { NotchTabs } from "@/features/shell/notch-tabs";

export function TitleBar() {
  return (
    <header
      className="relative z-10 grid h-10 shrink-0 grid-cols-[1fr_auto_1fr] items-start px-5"
      data-tauri-drag-region
    >
      <div
        className={cn("h-full", usesNativeTrafficLights && "w-[72px]")}
        data-tauri-drag-region
      />
      <NotchTabs />
      <div
        className="flex h-full items-center justify-end gap-1"
        data-tauri-drag-region
      >
        <FileTranscriptionCenter />
        <Tooltip>
          <AboutDialog
            trigger={
              <TooltipTrigger
                render={
                  <Button
                    aria-label="About Echo"
                    iconOnly
                    size="sm"
                    variant="ghost"
                  />
                }
              >
                <DotIcon name="info" size={15} />
              </TooltipTrigger>
            }
          />
          <TooltipContent>About Echo</TooltipContent>
        </Tooltip>
        <WindowControls />
      </div>
    </header>
  );
}
