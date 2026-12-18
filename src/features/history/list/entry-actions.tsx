import { useState } from "react";
import type { DotGlyphName } from "@/components/ui/dot-glyphs";
import { ConfirmButton } from "@/features/controls/confirm-button";
import { CopyAction } from "@/features/controls/copy-action";
import { IconAction } from "@/features/controls/icon-action";
import {
  deleteCapture,
  deleteHistoryEntry,
  deleteInputEntry,
  reprocessEntry,
  retranscribeEntry,
  toggleSaved,
} from "@/features/history/feed/history-actions";
import type { FeedEntry } from "@/features/history/feed/history-feed";
import { useHistorySourcesStore } from "@/features/history/feed/history-sources-store";
import {
  entrySourceId,
  usePlaybackStore,
} from "@/features/playback/playback-store";

const DeleteAction = ({ onDelete }: { onDelete: () => Promise<unknown> }) => (
  <ConfirmButton
    iconOnly
    label="Delete"
    onConfirm={async () => {
      await onDelete();
    }}
  />
);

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
  return <IconAction busy={busy} glyph={glyph} label={label} onClick={start} />;
}

const deleteDictation = async (id: number) => {
  if (usePlaybackStore.getState().sourceId === entrySourceId(id)) {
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
      <IconAction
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
