import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import {
  Dialog,
  DialogBody,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@ctrl-ui/react/ui/dialog";
import { DotIcon } from "@echo/ui/dot-icon";
import { listen } from "@tauri-apps/api/event";
import { useEffect, useState } from "react";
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

// History › Files already shows the result, so the dialog only opens elsewhere.
// The last result stays after close, so the panel keeps its content while it fades out.
const useFinishedFile = () => {
  const [result, setResult] = useState<FileJobCompletion | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  useEffect(
    () =>
      listenCancellable(() =>
        listen<unknown>("transcription-complete", ({ payload }) => {
          const parsed = FileJobCompletionSchema.safeParse(payload);
          if (parsed.success && !isFilesPageOpen()) {
            setResult(parsed.data);
            setIsOpen(true);
          }
        })
      ),
    []
  );
  return { close: () => setIsOpen(false), isOpen, result };
};

const isScrolledToEnd = (node: HTMLElement) =>
  node.scrollTop + node.clientHeight >= node.scrollHeight - 1;

// A fade into the panel's bg-deep over the last lines says the text goes on; it lifts once the end is in view.
const ResultText = ({ text }: { text: string }) => {
  const [atEnd, setAtEnd] = useState(true);
  return (
    <div className="relative">
      <p
        className="type-body max-h-60 overflow-y-auto whitespace-pre-wrap text-e-fg-1"
        onScroll={(event) => setAtEnd(isScrolledToEnd(event.currentTarget))}
        ref={(node) => {
          if (node) {
            setAtEnd(isScrolledToEnd(node));
          }
        }}
      >
        {text}
      </p>
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-e-bg-deep transition-opacity duration-(--e-dur-2) ease-(--e-ease-out)",
          atEnd && "opacity-0"
        )}
      />
    </div>
  );
};

export function TranscriptionResultDialog() {
  const { close, isOpen, result } = useFinishedFile();
  const openFiles = () => {
    close();
    useNavigationStore.getState().openPage("history", "files");
  };
  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) {
          close();
        }
      }}
      open={isOpen}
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
          <ResultText key={result?.jobId} text={result?.text ?? ""} />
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
