import { useCopyToClipboard } from "@ctrl-ui/react/hooks/use-copy-to-clipboard";
import { cn } from "@ctrl-ui/react/lib/cn";
import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import { toast } from "sonner";
import { IconAction } from "@/features/controls/icon-action";
import { couldnt } from "@/lib/copy";

const COPIED_MS = 2000;

interface CopyActionProps {
  appearance?: "icon" | "labelled";
  disabled?: boolean;
  /** What is copied, for the name ("Copy transcript") and the failure toast. */
  subject?: string;
  /** Read at click time, so long texts are only built when copied. */
  text: string | (() => string);
  variant?: "ghost" | "solid" | "surface";
}

// Both words share one cell: the button keeps the wider one's width.
const CopyWords = ({ copied }: { copied: boolean }) => (
  <span className="grid">
    {["Copy", "Copied"].map((word) => (
      <span
        aria-hidden="true"
        className={cn(
          "col-start-1 row-start-1 transition-opacity duration-(--e-dur-2) ease-(--e-ease-out)",
          (word === "Copied") !== copied && "opacity-0"
        )}
        key={word}
      >
        {word}
      </span>
    ))}
  </span>
);

export function CopyAction({
  appearance = "icon",
  disabled = false,
  subject,
  text,
  variant = "ghost",
}: CopyActionProps) {
  const { status, copyToClipboard } = useCopyToClipboard({
    copiedDuration: COPIED_MS,
    onCopyError: () => toast.error(couldnt(`copy ${subject ?? "the text"}`)),
  });
  const copied = status === "copied";
  const copy = () => {
    copyToClipboard(typeof text === "string" ? text : text()).catch(
      () => undefined
    );
  };
  const label = subject ? `Copy ${subject}` : "Copy";
  if (appearance === "icon") {
    return (
      <IconAction
        disabled={disabled}
        glyph={copied ? "check" : "copy"}
        label={copied ? "Copied" : label}
        onClick={copy}
        variant={variant}
      />
    );
  }
  return (
    <Button
      aria-label={copied ? "Copied" : label}
      disabled={disabled}
      onClick={copy}
      size="md"
      variant={variant}
    >
      <DotIcon name={copied ? "check" : "copy"} />
      <CopyWords copied={copied} />
    </Button>
  );
}
