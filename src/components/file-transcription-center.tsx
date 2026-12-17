import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@/components/ui/dot-icon";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import {
  isFinishedJob,
  useFileTranscriptionStore,
} from "@/stores/file-transcription-store";

/** Title-bar shortcut to History › Files, counting files still being transcribed. */
export function FileTranscriptionCenter() {
  const openPage = useNavigationStore((state) => state.openPage);
  const runningCount = useFileTranscriptionStore(
    (state) => state.items.filter((item) => !isFinishedJob(item)).length
  );
  return (
    <Button
      aria-label={
        runningCount > 0
          ? `File transcriptions, ${runningCount} in progress`
          : "File transcriptions"
      }
      className="relative"
      iconOnly
      onClick={() => openPage("history", "files")}
      size="sm"
      title="File transcriptions"
      variant="ghost"
    >
      <DotIcon name="waveform" size={15} />
      {runningCount > 0 ? (
        <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-e-lit font-semibold text-[10px] text-e-on-lit">
          {runningCount}
        </span>
      ) : null}
    </Button>
  );
}
