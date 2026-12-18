import {
  DialogContent,
  type DialogContentProps,
} from "@ctrl-ui/react/ui/dialog";
import { useRef } from "react";

export function DialogSurface(
  props: Omit<DialogContentProps, "className" | "initialFocus">
) {
  const surfaceRef = useRef<HTMLDivElement>(null);
  return (
    <DialogContent
      className="w-[440px] max-w-[calc(100vw-2rem)] [--cui-popup-background:var(--e-bg-deep)]"
      // A keyboard open lands on the first control; any other open focuses the panel, so no ring shows before a key press.
      initialFocus={(openType) => openType === "keyboard" || surfaceRef.current}
      ref={surfaceRef}
      tabIndex={-1}
      {...props}
    />
  );
}
