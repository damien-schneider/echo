import { Button, type ButtonProps } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { invoke } from "@tauri-apps/api/core";
import { toast } from "sonner";
import { DotIcon } from "@/components/ui/dot-icon";
import { revealFolderLabel } from "@/lib/os";
import { errorMessage } from "@/lib/utils";

interface RevealFolderButtonProps {
  /** Tauri command that opens the folder in the file manager. */
  command: string;
  disabled?: boolean;
  /** Icon only, with the label as its tooltip. */
  iconOnly?: boolean;
  /** Defaults to the platform's "Show in Finder". */
  label?: string;
  variant?: ButtonProps["variant"];
}

const reveal = (command: string) => () =>
  invoke(command).catch((error: unknown) => {
    toast.error(errorMessage(error, "Couldn’t open the folder — try again"));
  });

/** Opens a folder in Finder, Explorer or the file manager. */
export function RevealFolderButton({
  command,
  disabled = false,
  iconOnly = false,
  label = revealFolderLabel(),
  variant = "surface",
}: RevealFolderButtonProps) {
  if (!iconOnly) {
    return (
      <Button
        disabled={disabled}
        onClick={reveal(command)}
        size="md"
        variant={variant}
      >
        <DotIcon name="folder" />
        {label}
      </Button>
    );
  }
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              aria-label={label}
              disabled={disabled}
              iconOnly
              onClick={reveal(command)}
              variant={variant}
            />
          }
        >
          <DotIcon name="folder" />
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
