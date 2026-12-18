import { Button, type ButtonProps } from "@ctrl-ui/react/ui/button";
import { invoke } from "@tauri-apps/api/core";
import { DotIcon } from "@/components/ui/dot-icon";
import { IconAction } from "@/features/controls/icon-action";
import { tellOnFailure } from "@/lib/async/report-failure";
import { revealFolderLabel } from "@/lib/os";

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
  tellOnFailure(() => invoke(command), "open the folder");

/** Opens a folder in Finder, Explorer or the file manager. */
export function RevealFolderButton({
  command,
  disabled = false,
  iconOnly = false,
  label = revealFolderLabel(),
  variant = "ghost",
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
    <IconAction
      disabled={disabled}
      glyph="folder"
      label={label}
      onClick={reveal(command)}
      variant={variant}
    />
  );
}
