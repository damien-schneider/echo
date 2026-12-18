import { useCopyToClipboard } from "@ctrl-ui/react/hooks/use-copy-to-clipboard";
import { Button } from "@ctrl-ui/react/ui/button";
import { toast } from "sonner";
import { DotIcon } from "@/components/ui/dot-icon";
import { IconAction } from "@/features/controls/icon-action";
import { couldnt } from "@/lib/copy";
import { cn } from "@/lib/utils";

const COPIED_MS = 2000;

interface CopyActionProps {
  /** Icon-only row action, or a labelled button (dialog footers). */
  appearance?: "icon" | "labelled";
  disabled?: boolean;
  /** What is copied, for the name ("Copy transcript") and the failure toast. */
  subject?: string;
  /** Read at click time, so long texts are only built when copied. */
  text: string | (() => string);
  variant?: "ghost" | "solid" | "surface";
}

/** Copies text; the glyph turns to a check and the name to "Copied" for two seconds. */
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
      {/* both words share one cell: the button keeps the wider one's width */}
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
    </Button>
  );
}
