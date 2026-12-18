import {
  DialogContent,
  type DialogContentProps,
} from "@ctrl-ui/react/ui/dialog";

export function DialogSurface(props: Omit<DialogContentProps, "className">) {
  return (
    <DialogContent
      className="w-[440px] max-w-[calc(100vw-2rem)] [--cui-popup-background:var(--e-bg-deep)]"
      {...props}
    />
  );
}
