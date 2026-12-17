import { Button } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { useState } from "react";
import type { DotGlyphName } from "@/components/ui/dot-glyphs";
import { DotIcon } from "@/components/ui/dot-icon";
import {
  copyText,
  deleteCapture,
  deleteHistoryEntry,
  deleteInputEntry,
  reprocessEntry,
  retranscribeEntry,
  toggleSaved,
} from "@/features/history/feed/history-actions";
import type { FeedEntry } from "@/features/history/feed/history-feed";
import { useHistorySourcesStore } from "@/features/history/feed/history-sources-store";
import { usePlaybackStore } from "@/features/history/playback/playback-store";
import { useSecondClickConfirmation } from "@/hooks/use-second-click-confirmation";
import { cn } from "@/lib/utils";

const COPIED_FEEDBACK_MS = 2000;

interface ActionButtonProps {
  busy?: boolean;
  danger?: boolean;
  glyph: DotGlyphName;
  label: string;
  onClick: () => void;
}

function ActionButton({
  glyph,
  label,
  onClick,
  busy,
  danger,
}: ActionButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            aria-label={label}
            disabled={busy}
            iconOnly
            onClick={onClick}
            tone={danger ? "danger" : "neutral"}
            variant="ghost"
          />
        }
      >
        <DotIcon className={cn(busy && "animate-pulse")} name={glyph} />
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function CopyAction({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (await copyText(text)) {
      setCopied(true);
      setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
    }
  };
  return (
    <ActionButton
      glyph={copied ? "check" : "copy"}
      label={copied ? "Copied" : "Copy"}
      onClick={copy}
    />
  );
}

function DeleteAction({ onDelete }: { onDelete: () => Promise<unknown> }) {
  const confirmation = useSecondClickConfirmation();
  return (
    <ActionButton
      busy={confirmation.isRunning}
      danger={confirmation.isAwaitingConfirmation}
      glyph={confirmation.isAwaitingConfirmation ? "check" : "trash"}
      label={
        confirmation.isAwaitingConfirmation ? "Click again to delete" : "Delete"
      }
      onClick={() =>
        confirmation.runOnSecondClick(async () => {
          await onDelete();
        })
      }
    />
  );
}

function BusyAction({
  glyph,
  label,
  run,
}: {
  glyph: DotGlyphName;
  label: string;
  run: () => Promise<unknown>;
}) {
  const [busy, setBusy] = useState(false);
  const start = async () => {
    setBusy(true);
    try {
      await run();
    } finally {
      setBusy(false);
    }
  };
  return (
    <ActionButton busy={busy} glyph={glyph} label={label} onClick={start} />
  );
}

const deleteDictation = async (id: number) => {
  if (usePlaybackStore.getState().entryId === id) {
    usePlaybackStore.getState().stop();
  }
  await deleteHistoryEntry(id);
};

const deleteTyped = async (id: number) => {
  if (await deleteInputEntry(id)) {
    await useHistorySourcesStore.getState().reload("typed");
  }
};

/** Row buttons for one entry; dictations get the full set. */
export function EntryActions({ item }: { item: FeedEntry }) {
  if (item.kind === "typed") {
    return (
      <>
        <CopyAction text={item.text} />
        <DeleteAction onDelete={() => deleteTyped(item.entry.id)} />
      </>
    );
  }
  if (item.kind === "capture") {
    return (
      <>
        <CopyAction text={item.text} />
        <DeleteAction onDelete={() => deleteCapture(item.entry.id)} />
      </>
    );
  }
  const { id, saved } = item.entry;
  return (
    <>
      <CopyAction text={item.text} />
      <ActionButton
        glyph={saved ? "star-filled" : "star"}
        label={saved ? "Unstar" : "Star"}
        onClick={() => toggleSaved(id)}
      />
      <BusyAction
        glyph="redo"
        label="Retranscribe"
        run={() => retranscribeEntry(id)}
      />
      <BusyAction
        glyph="wand"
        label="Process again"
        run={() => reprocessEntry(id)}
      />
      <DeleteAction onDelete={() => deleteDictation(id)} />
    </>
  );
}
