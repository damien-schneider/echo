import { RevealFolderButton } from "@/components/ui/reveal-folder-button";
import { CouldntLoad } from "@/features/load-states/couldnt-load";
import { thisDevice } from "@/lib/os";

interface HistoryErrorStateProps {
  /** The backend's reason, shown as a footnote. */
  detail?: string;
  onRetry: () => void;
  /** What failed to load, e.g. "your typed text". */
  subject: string;
}

/** History failed to load: try again or check the recordings on disk. */
export function HistoryErrorState({
  detail,
  onRetry,
  subject,
}: HistoryErrorStateProps) {
  return (
    <CouldntLoad
      actions={
        <RevealFolderButton
          command="open_recordings_folder"
          label="Open recordings folder"
        />
      }
      description={`Your recordings are still on ${thisDevice()}. Try again, or open the folder to check them.`}
      detail={detail}
      onRetry={onRetry}
      subject={subject}
    />
  );
}
