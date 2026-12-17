import { Button } from "@ctrl-ui/react/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import { listen } from "@tauri-apps/api/event";
import { useEffect, useState } from "react";
import { DotIcon } from "@/components/ui/dot-icon";
import { copyText } from "@/features/history/feed/history-actions";
import { useNavigationStore } from "@/features/navigation/navigation-store";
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
      <DialogContent className="max-w-lg">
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
          <p className="max-h-60 overflow-y-auto whitespace-pre-wrap text-[14px] text-e-fg-1 leading-[1.5]">
            {result?.text}
          </p>
          {result?.warning ? (
            <p className="mt-3 text-[12px] text-e-fg-3">{result.warning}</p>
          ) : null}
        </DialogBody>
        <DialogFooter>
          <Button onClick={openFiles} variant="ghost">
            Show in History
          </Button>
          <Button onClick={() => copyText(result?.text ?? "")} variant="solid">
            <DotIcon name="copy" />
            Copy
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
