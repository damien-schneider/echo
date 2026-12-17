import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@/components/ui/dot-icon";
import { RevealFolderButton } from "@/components/ui/reveal-folder-button";
import { StatusPanel } from "@/features/settings/status-panel";
import { thisDevice } from "@/lib/os";

interface HistoryErrorStateProps {
  /** The backend's reason, shown as a footnote. */
  detail: string;
  onRetry: () => void;
}

/** History failed to load: try again or check the recordings on disk. */
export function HistoryErrorState({ detail, onRetry }: HistoryErrorStateProps) {
  return (
    <StatusPanel
      actions={
        <>
          <Button onClick={onRetry} variant="surface">
            <DotIcon name="redo" />
            Try again
          </Button>
          <RevealFolderButton
            command="open_recordings_folder"
            label="Open recordings folder"
          />
        </>
      }
      description={`Your recordings are still on ${thisDevice()}. Try again, or open the folder to check them.`}
      detail={detail}
      role="alert"
      title="Couldn’t load your transcriptions"
      visual={<DotIcon className="text-e-fg-1" name="warning" size={22} />}
    />
  );
}
