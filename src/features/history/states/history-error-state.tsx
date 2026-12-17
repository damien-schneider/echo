import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@/components/ui/dot-icon";
import { openRecordingsFolder } from "@/features/history/feed/history-actions";
import { StatusPanel } from "@/features/history/states/status-panel";

interface HistoryErrorStateProps {
  /** The backend's reason, shown as a footnote. */
  detail: string;
  onRetry: () => void;
}

/** History failed to load: try again or check the recordings on disk. */
export function HistoryErrorState({ detail, onRetry }: HistoryErrorStateProps) {
  return (
    <div role="alert">
      <StatusPanel
        actions={
          <>
            <Button onClick={onRetry} variant="surface">
              <DotIcon name="redo" />
              Try again
            </Button>
            <Button onClick={() => openRecordingsFolder()} variant="ghost">
              <DotIcon name="folder" />
              Open recordings folder
            </Button>
          </>
        }
        description="Your recordings are still on this Mac. Try again, or open the folder to check them."
        detail={detail}
        title="Couldn’t load your transcriptions"
        visual={<DotIcon className="text-e-fg-1" name="warning" size={22} />}
      />
    </div>
  );
}
