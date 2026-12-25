import { Button, type ButtonProps } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import { invoke } from "@tauri-apps/api/core";
import { IconAction } from "@/features/controls/icon-action";
import { tellOnFailure } from "@/lib/async/report-failure";
import { revealFolderLabel } from "@/lib/os";

interface RevealFolderButtonProps {
  command: string;
  disabled?: boolean;
  iconOnly?: boolean;
  /** Defaults to the platform's "Show in Finder". */
  label?: string;
  variant?: ButtonProps["variant"];
}

const reveal = (command: string) => () =>
  tellOnFailure(() => invoke(command), "open the folder");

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
    <IconAction
      disabled={disabled}
      glyph="folder"
      label={label}
      onClick={reveal(command)}
      variant={variant}
    />
  );
}
