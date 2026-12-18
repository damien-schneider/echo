import { Button } from "@ctrl-ui/react/ui/button";
import type { ReactNode } from "react";
import { DotIcon } from "@/components/ui/dot-icon";
import { StatusPanel } from "@/features/settings/status-panel";
import { couldntLoad, TRY_AGAIN } from "@/lib/copy";

interface CouldntLoadProps {
  /** Buttons after Try again, e.g. "Open recordings folder". */
  actions?: ReactNode;
  /** What still holds, e.g. that recordings are safe on disk. Page layout only. */
  description?: string;
  /** The backend's reason, shown small under the message. */
  detail?: string;
  /** "page" replaces the page body; "inline" fills the row it sits in, which sets the padding. */
  layout?: "inline" | "page";
  onRetry: () => void;
  /** What failed to load, e.g. "your meetings". */
  subject: string;
}

/** "Couldn’t load <subject>." with Try again, and the backend's reason as a muted footnote. */
export function CouldntLoad({
  actions,
  description,
  detail,
  layout = "page",
  onRetry,
  subject,
}: CouldntLoadProps) {
  const retry = (
    <Button onClick={onRetry} size="md" variant="surface">
      <DotIcon name="redo" />
      {TRY_AGAIN}
    </Button>
  );
  if (layout === "page") {
    return (
      <StatusPanel
        actions={
          <>
            {retry}
            {actions}
          </>
        }
        description={description}
        detail={detail}
        role="alert"
        title={couldntLoad(subject)}
        visual={<DotIcon className="text-e-fg-1" name="warning" size={22} />}
      />
    );
  }
  return (
    <div
      className="flex min-w-0 flex-1 items-center gap-4 starting:opacity-0 transition-opacity duration-(--e-dur-2) ease-(--e-ease-out)"
      role="alert"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="type-row-desc text-e-rec-text">{couldntLoad(subject)}</p>
        {detail ? (
          <p className="break-words font-mono text-[10.5px] text-e-fg-3">
            {detail}
          </p>
        ) : null}
      </div>
      {retry}
      {actions}
    </div>
  );
}
