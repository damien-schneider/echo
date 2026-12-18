import {
  DialogContent,
  type DialogContentProps,
} from "@ctrl-ui/react/ui/dialog";

/** Every Echo dialog's surface: 440 px on the deepest background, like About. */
export function DialogSurface(props: Omit<DialogContentProps, "className">) {
  return (
    <DialogContent
      className="w-[440px] max-w-[calc(100vw-2rem)] [--cui-popup-background:var(--e-bg-deep)]"
      {...props}
    />
  );
}
