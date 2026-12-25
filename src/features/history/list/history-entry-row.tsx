import type { ReactNode } from "react";
import type { DotGlyphName } from "@/components/ui/dot-glyphs";
import { DotIcon } from "@/components/ui/dot-icon";
import type { FeedEntry } from "@/features/history/feed/history-feed";
import { dateOfSeconds } from "@/features/history/feed/history-time";
import { EntryActions } from "@/features/history/list/entry-actions";
import type { TextSpan } from "@/features/history/list/fix-word";
import { FixWordRow } from "@/features/history/list/fix-word-row";
import {
  FIX_WORDS_ATTRIBUTE,
  useFixWordStore,
} from "@/features/history/list/fix-word-store";
import { DotPlayButton } from "@/features/playback/dot-play-button";
import { usePlaybackStore } from "@/features/playback/playback-store";
import { useRecording } from "@/features/playback/use-recording";
import { WaveformScrubber } from "@/features/playback/waveform-scrubber";
import { clockTime, formatClock } from "@/lib/utils/time-format";

const LEAD_GLYPHS: Record<FeedEntry["kind"], DotGlyphName> = {
  capture: "bookmark",
  dictation: "microphone",
  typed: "keyboard",
};

const LEAD_LABELS: Record<FeedEntry["kind"], string> = {
  capture: "Capture",
  dictation: "Dictation",
  typed: "Typed",
};

function GlyphLead({ kind }: { kind: FeedEntry["kind"] }) {
  return (
    <span className="flex size-9 items-center justify-center text-e-fg-2">
      <DotIcon label={LEAD_LABELS[kind]} name={LEAD_GLYPHS[kind]} size={13} />
    </span>
  );
}

function PlayLead({ entryId, src }: { entryId: number; src: string }) {
  const playing = usePlaybackStore(
    (state) => state.entryId === entryId && state.playing
  );
  const toggle = usePlaybackStore((state) => state.toggle);
  return (
    <DotPlayButton
      label={playing ? "Pause recording" : "Play recording"}
      onClick={() => toggle(entryId, src)}
      playing={playing}
    />
  );
}

interface EntryMetaProps {
  item: FeedEntry;
  /** Seconds of the recording, once known. */
  length?: number;
}

function EntryMeta({ item, length }: EntryMetaProps) {
  const saved = item.kind === "dictation" && item.entry.saved;
  return (
    <p className="flex flex-wrap items-center gap-x-3 text-[12px] text-e-fg-3 tabular-nums">
      {item.app ? (
        <span className="font-medium text-e-fg-2">{item.app}</span>
      ) : null}
      <time dateTime={dateOfSeconds(item.timestamp).toISOString()}>
        {clockTime(dateOfSeconds(item.timestamp))}
      </time>
      {length === undefined ? null : <span>{formatClock(length)}</span>}
      {saved ? (
        <DotIcon
          className="text-e-fg-2"
          label="Starred"
          name="star-filled"
          size={11}
        />
      ) : null}
    </p>
  );
}

function EntryText({
  text,
  fixing,
}: {
  text: string;
  fixing: TextSpan | null;
}) {
  if (!text.trim()) {
    return (
      <span className="text-e-fg-3">
        Nothing was heard. Retranscribe to try again.
      </span>
    );
  }
  if (!fixing) {
    return text;
  }
  return (
    <>
      {text.slice(0, fixing.start)}
      <mark className="rounded-[4px] bg-e-haze-2 px-[3px] text-e-fg-1">
        {text.slice(fixing.start, fixing.end)}
      </mark>
      {text.slice(fixing.end)}
    </>
  );
}

function LoadedWaveform() {
  const position = usePlaybackStore((state) => state.position);
  return (
    <div className="flex items-center gap-2.5 pt-1.5 pb-0.5">
      <WaveformScrubber />
      <span className="type-mono text-[11px] text-e-fg-3">
        {formatClock(position)}
      </span>
    </div>
  );
}

interface EntryRowProps {
  item: FeedEntry;
  lead: ReactNode;
  length?: number;
}

/** Lead (play or kind glyph), text, meta, hover actions in reserved space. */
function EntryRow({ item, lead, length }: EntryRowProps) {
  const fixing = useFixWordStore((state) =>
    state.target?.entryKey === item.key ? state.target.span : null
  );
  const clearFixing = useFixWordStore((state) => state.clear);
  const isLoaded = usePlaybackStore(
    (state) => item.kind === "dictation" && state.entryId === item.entry.id
  );
  const canFixWords = item.kind === "dictation" && item.text.trim() !== "";
  return (
    <li className="group/entry hover-fill mx-3 flex gap-3.5 rounded-(--radius-panel) px-3 py-3">
      <div className="w-9 shrink-0">{lead}</div>
      <div className="flex min-w-0 flex-1 flex-col gap-[7px]">
        <div className="flow-root">
          <div className="float-right -my-[7.5px] ml-3.5 flex items-center gap-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover/entry:opacity-100">
            <EntryActions item={item} />
          </div>
          <p
            className="whitespace-pre-wrap break-words text-[14px] text-e-fg-1 leading-[1.5]"
            {...(canFixWords ? { [FIX_WORDS_ATTRIBUTE]: item.key } : {})}
          >
            <EntryText fixing={fixing} text={item.text} />
          </p>
        </div>
        {fixing ? (
          <FixWordRow
            heard={item.text.slice(fixing.start, fixing.end)}
            onDone={clearFixing}
          />
        ) : null}
        <EntryMeta item={item} length={length} />
        {isLoaded ? <LoadedWaveform /> : null}
      </div>
    </li>
  );
}

type DictationItem = Extract<FeedEntry, { kind: "dictation" }>;

function DictationRow({ item }: { item: DictationItem }) {
  const recording = useRecording(item.entry.file_name);
  if (recording.status !== "ready") {
    return <EntryRow item={item} lead={<GlyphLead kind="dictation" />} />;
  }
  return (
    <EntryRow
      item={item}
      lead={<PlayLead entryId={item.entry.id} src={recording.src} />}
      length={recording.duration}
    />
  );
}

/** One History entry; a dictation also plays back. */
export function HistoryEntryRow({ item }: { item: FeedEntry }) {
  return item.kind === "dictation" ? (
    <DictationRow item={item} />
  ) : (
    <EntryRow item={item} lead={<GlyphLead kind={item.kind} />} />
  );
}
