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
import type React from "react";
import { useEffect, useState } from "react";
import {
  type ErrorDialogContent,
  errorDialogContent,
} from "@/components/error-dialog-payload";
import { DotIcon } from "@/components/ui/dot-icon";
import { DialogSurface } from "@/features/shell/dialog-surface";
import { listenCancellable } from "@/lib/tauri-listener";

export const ErrorDialog: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [errorData, setErrorData] = useState<ErrorDialogContent>({
    message: "",
    title: "",
  });
  useEffect(
    () =>
      listenCancellable(() =>
        listen<unknown>("show-error-dialog", (event) => {
          setErrorData(errorDialogContent(event.payload));
          setIsOpen(true);
        })
      ),
    []
  );
  const handleClose = () => {
    setIsOpen(false);
  };
  return (
    <Dialog onOpenChange={setIsOpen} open={isOpen}>
      <DialogSurface>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <DotIcon className="text-e-rec-text" name="warning" size={15} />
            {errorData.title}
          </DialogTitle>
          <DialogDescription>{errorData.message}</DialogDescription>
        </DialogHeader>

        {errorData.details ? (
          <DialogBody>
            <p className="type-mono break-words rounded-xl bg-e-fill-1 p-3 text-e-fg-3">
              {errorData.details}
            </p>
          </DialogBody>
        ) : null}

        <DialogFooter>
          <Button onClick={handleClose} size="md" variant="solid">
            Close
          </Button>
        </DialogFooter>
      </DialogSurface>
    </Dialog>
  );
};
