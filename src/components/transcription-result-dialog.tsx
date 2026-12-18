import { Button } from "@ctrl-ui/react/ui/button";
import {
  Dialog,
  DialogBody,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import { listen } from "@tauri-apps/api/event";
import { useEffect, useState } from "react";
import { DotIcon } from "@/components/ui/dot-icon";
import { CopyAction } from "@/features/controls/copy-action";
import { useNavigationStore } from "@/features/navigation/navigation-store";
import { DialogSurface } from "@/features/shell/dialog-surface";
import { listenCancellable } from "@/lib/tauri-listener";
import {
  type FileJobCompletion,
  FileJobCompletionSchema,
} from "@/stores/file-transcription-store";

const isFilesPageOpen = () => {
  const { tab, pages } = useNavigationStore.getState();
  return tab === "history" && pages.history === "files";
};

/** Shows a finished file's transcript, unless History › Files already shows it. */
export function TranscriptionResultDialog() {
  const [result, setResult] = useState<FileJobCompletion | null>(null);
  useEffect(
    () =>
      listenCancellable(() =>
        listen<unknown>("transcription-complete", ({ payload }) => {
          const parsed = FileJobCompletionSchema.safeParse(payload);
          if (parsed.success && !isFilesPageOpen()) {
            setResult(parsed.data);
          }
        })
      ),
    []
  );
  const openFiles = () => {
    setResult(null);
    useNavigationStore.getState().openPage("history", "files");
  };
  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) {
          setResult(null);
        }
      }}
      open={result !== null}
    >
      <DialogSurface>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DotIcon name="check" size={15} />
            Transcribed
          </DialogTitle>
          {result?.fileName ? (
            <DialogDescription>{result.fileName}</DialogDescription>
          ) : null}
        </DialogHeader>
        <DialogBody>
          <p className="type-body max-h-60 overflow-y-auto whitespace-pre-wrap text-e-fg-1">
            {result?.text}
          </p>
          {result?.warning ? (
            <p className="type-row-desc mt-3 text-e-fg-3">{result.warning}</p>
          ) : null}
        </DialogBody>
        <DialogFooter>
          <Button onClick={openFiles} size="md" variant="ghost">
            Show in History
          </Button>
          <CopyAction
            appearance="labelled"
            subject="the transcript"
            text={result?.text ?? ""}
            variant="solid"
          />
        </DialogFooter>
      </DialogSurface>
    </Dialog>
  );
}
