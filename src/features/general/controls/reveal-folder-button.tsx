import { Button } from "@ctrl-ui/react/ui/button";
import { invoke } from "@tauri-apps/api/core";
import { useState } from "react";
import { DotIcon } from "@/components/ui/dot-icon";
import { revealFolderLabel } from "@/features/general/lib/platform-words";

interface RevealFolderButtonProps {
  command: string;
  disabled?: boolean;
}

/** Ghost "Show in Finder" button that runs a Tauri command opening a folder. */
export function RevealFolderButton({
  command,
  disabled = false,
}: RevealFolderButtonProps) {
  const [failed, setFailed] = useState(false);
  const reveal = async () => {
    setFailed(false);
    try {
      await invoke(command);
    } catch {
      setFailed(true);
    }
  };
  return (
    <Button
      disabled={disabled}
      onClick={reveal}
      size="md"
      title={failed ? "Couldn't open the folder. Try again." : undefined}
      tone={failed ? "danger" : "neutral"}
      variant="ghost"
    >
      <DotIcon name="folder" size={15} />
      {revealFolderLabel()}
    </Button>
  );
}
